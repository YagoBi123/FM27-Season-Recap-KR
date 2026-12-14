using System;
using System.Collections.Generic;
using System.Globalization;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-subqlook-v2 (GEMINI-51): FM-style tactical pitch + starter/bench list + drag ghost + queue bar
    /// for the in-FM substitution window (ref-14 A/B/C/D, ref-5 row cells). Pure view layer under CONTRACT.txt;
    /// every element uses PickingMode.Ignore so GPT-50 owns cursor hit-testing without stealing FM clicks.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const float SubQLookW = 600f, SubQLookH = 490f; // 1080p real px (after InFmTextK 0.8)
        private const int SqMaxPitch = 16, SqMaxRows = 40, SqMaxQueue = 5;

        private static string SqPitchName(string n)
        {
            if (string.IsNullOrWhiteSpace(n)) return n;
            n = n.Trim(); int sp = n.LastIndexOf(' ');
            return sp > 0 && sp < n.Length - 1 ? n.Substring(sp + 1) : n;
        }

        private static readonly Color SqTurfA = new Color(0.180f, 0.416f, 0.224f, 1f);
        private static readonly Color SqTurfB = new Color(0.153f, 0.361f, 0.192f, 1f);
        private static readonly Color SqPitchLine = new Color(1f, 1f, 1f, 0.30f);
        private static readonly Color SqPitchStatBg = new Color(0.04f, 0.08f, 0.05f, 0.76f);
        private static readonly Color SqPitchText = new Color(0.95f, 0.97f, 0.95f, 1f);
        private static readonly Color SqPitchSubText = new Color(0.85f, 0.90f, 0.86f, 1f);
        private static readonly Color SqPitchLowCond = new Color(1.00f, 0.44f, 0.38f, 1f);
        private static readonly Color SqListLowCondLight = new Color(0.76f, 0.18f, 0.14f, 1f);
        private static readonly Color SqListLowCondDark = new Color(0.94f, 0.41f, 0.35f, 1f);
        private static readonly Color SqGreenPill = new Color(0.176f, 0.706f, 0.388f, 1f);
        private static readonly Color SqGreenInk = new Color(0.03f, 0.11f, 0.06f, 1f);
        private static readonly Color SqGreenBright = new Color(0.32f, 0.88f, 0.53f, 1f);
        private static readonly Color SqGreenDarkText = new Color(0.09f, 0.47f, 0.24f, 1f);
        private static readonly Color SqGreenRowBg = new Color(0.176f, 0.706f, 0.388f, 0.16f);
        private static readonly Color SqGreenQueueBg = new Color(0.176f, 0.706f, 0.388f, 0.15f);
        private static readonly Color SqGreenQueueEdge = new Color(0.176f, 0.706f, 0.388f, 0.48f);
        private static readonly Color SqAmberPill = new Color(0.949f, 0.694f, 0.204f, 1f);
        private static readonly Color SqAmberEdge = new Color(1.00f, 0.88f, 0.52f, 1f);
        private static readonly Color SqAmberInk = new Color(0.08f, 0.06f, 0.04f, 1f);
        private static readonly Color SqDragRowBg = new Color(0.949f, 0.694f, 0.204f, 0.24f);
        private static readonly Color SqPickRowBg = new Color(0.949f, 0.694f, 0.204f, 0.13f);
        private static readonly Color SqGhostBg = new Color(0.10f, 0.09f, 0.06f, 0.92f);
        private static readonly Color SqGreyCircleBg = new Color(0.27f, 0.30f, 0.28f, 1f);
        private static readonly Color SqGreyCircleEdge = new Color(0.50f, 0.55f, 0.52f, 1f);
        private static readonly Color SqGreyCircleText = new Color(0.83f, 0.86f, 0.84f, 1f);
        private static readonly Color SqGkCircleBg = new Color(0.09f, 0.16f, 0.13f, 0.96f);
        private static readonly Color SqSentCircleBg = new Color(0.56f, 0.12f, 0.12f, 0.96f);
        private static readonly Color SqInjOrange = new Color(0.94f, 0.44f, 0.21f, 1f);
        private static readonly Color SqBookYellow = new Color(0.96f, 0.80f, 0.27f, 1f);
        private static readonly Color SqSentRed = new Color(0.90f, 0.27f, 0.27f, 1f);

        private static readonly string[] SqCondPlain = BuildSqCondTable(false);
        private static readonly string[] SqCondPct = BuildSqCondTable(true);
        private static readonly string[] SqSendCaptions =
        {
            "보내기 (0명)", "보내기 (1명)", "보내기 (2명)", "보내기 (3명)", "보내기 (4명)", "보내기 (5명)"
        };

        private static string[] BuildSqCondTable(bool pct)
        {
            var arr = new string[101];
            for (int i = 0; i <= 100; i++)
                arr[i] = pct ? i.ToString(CultureInfo.InvariantCulture) + "%" : i.ToString(CultureInfo.InvariantCulture);
            return arr;
        }

        private sealed class SubQLookState
        {
            internal VisualElement Body, PitchBox, ListBox, StarterHdr, QueueRow, StatusRow, SendBtn, GhostPill, DropBanner;
            internal Label BlockLbl, HintLbl, SendLbl, SendSubLbl, GhostPosLbl, GhostNameLbl, DropOutLbl, DropInLbl;
            internal InFmLook Look;
            internal Color ClubRing, ClubFill, LowCondListCol, QueueTextCol, RateHighCol, RateMidCol, RateLowCol, SendIdleBg, SendIdleFg;
            internal bool Thin, Compact720;
            internal float CircleD, AppliedRowH, AppliedPitchH;
            internal int Version = -1, PitchCount, RowCount, QueueCount;

            internal bool DragActive, SendCan;
            internal string LastDragName, LastDropOn, LastDragShort, LastDragPos;
            internal string BlockCache, HintCache, SendCache, GhostPosCache, GhostNameCache, DropOutCache, DropInCache;

            // Pitch nodes (up to SqMaxPitch)
            internal readonly VisualElement[] PitchAnchors = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchBoxes = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchCircles = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchGreenSlots = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchDropSlots = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchStrikes = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchCards = new VisualElement[SqMaxPitch];
            internal readonly Label[] PitchInj = new Label[SqMaxPitch];
            internal readonly Label[] PitchGreenLbls = new Label[SqMaxPitch];
            internal readonly Label[] PitchDropLbls = new Label[SqMaxPitch];
            internal readonly Label[] PitchDotLbls = new Label[SqMaxPitch];
            internal readonly Label[] PitchNameLbls = new Label[SqMaxPitch];
            internal readonly Label[] PitchCondLbls = new Label[SqMaxPitch];
            internal readonly Label[] PitchRateLbls = new Label[SqMaxPitch];
            internal readonly string[] PitchNames = new string[SqMaxPitch];
            internal readonly string[] PitchShorts = new string[SqMaxPitch];
            internal readonly string[] PitchPairWith = new string[SqMaxPitch];
            internal readonly string[] PitchDotCache = new string[SqMaxPitch];
            internal readonly string[] PitchNameCache = new string[SqMaxPitch];
            internal readonly string[] PitchCondCache = new string[SqMaxPitch];
            internal readonly string[] PitchRateCache = new string[SqMaxPitch];
            internal readonly string[] PitchGreenCache = new string[SqMaxPitch];
            internal readonly string[] PitchDropCache = new string[SqMaxPitch];
            internal readonly int[] PitchRowIndex = new int[SqMaxPitch];
            internal readonly float[] PitchX = new float[SqMaxPitch], PitchY = new float[SqMaxPitch];
            internal readonly bool[] PitchIsGk = new bool[SqMaxPitch];
            internal readonly bool[] PitchDim = new bool[SqMaxPitch];
            internal readonly bool[] PitchSent = new bool[SqMaxPitch];
            internal readonly byte[] PitchMode = new byte[SqMaxPitch]; // 0 unset, 1 normal, 2 paired/dim, 3 sent, 4 dropOn

            // List rows (up to SqMaxRows)
            internal readonly VisualElement[] RowBenchHdrs = new VisualElement[SqMaxRows];
            internal readonly VisualElement[] ListRows = new VisualElement[SqMaxRows];
            internal readonly VisualElement[] RowCards = new VisualElement[SqMaxRows];
            internal readonly Label[] RowPosLbls = new Label[SqMaxRows];
            internal readonly Label[] RowNameLbls = new Label[SqMaxRows];
            internal readonly Label[] RowInjLbls = new Label[SqMaxRows];
            internal readonly Label[] RowWaitLbls = new Label[SqMaxRows];
            internal readonly Label[] RowCondLbls = new Label[SqMaxRows];
            internal readonly Label[] RowRateLbls = new Label[SqMaxRows];
            internal readonly string[] RowNames = new string[SqMaxRows];
            internal readonly string[] RowShorts = new string[SqMaxRows];
            internal readonly string[] RowPosRaw = new string[SqMaxRows];
            internal readonly string[] RowPosCache = new string[SqMaxRows];
            internal readonly string[] RowNameCache = new string[SqMaxRows];
            internal readonly string[] RowCondCache = new string[SqMaxRows];
            internal readonly string[] RowRateCache = new string[SqMaxRows];
            internal readonly bool[] RowPicked = new bool[SqMaxRows];
            internal readonly bool[] RowDim = new bool[SqMaxRows];
            internal readonly bool[] RowQueued = new bool[SqMaxRows];
            internal readonly byte[] RowVisualMode = new byte[SqMaxRows]; // 0 unset, 1 normal, 2 dim, 3 queued, 4 picked, 5 dragging

            // Queue pills (up to SqMaxQueue)
            internal readonly VisualElement[] QueuePills = new VisualElement[SqMaxQueue];
            internal readonly VisualElement[] QueueRemoveBoxes = new VisualElement[SqMaxQueue];
            internal readonly Label[] QueueOutLbls = new Label[SqMaxQueue];
            internal readonly Label[] QueueInLbls = new Label[SqMaxQueue];
            internal readonly Label[] QueueRmLbls = new Label[SqMaxQueue];
            internal readonly string[] QueueOutCache = new string[SqMaxQueue];
            internal readonly string[] QueueInCache = new string[SqMaxQueue];
        }

        private SubQLookState _sqLook;

        private void SubQLookDispose()
        {
            _sqLook = null;
        }

        private void SubQLookBuild(VisualElement body, InFmLook look, bool thin)
        {
            SubQLookDispose();
            if (body == null) return;
            body.Clear();

            InFmLook eff = _weblookOn && !_setsOn && !look.Light ? InFmLook.MukWeb : look;
            Color? rawClub = TryGetOurClubColor();
            Color clubRing = eff.ResolveClubEdge(rawClub);
            Color clubBase = rawClub ?? clubRing;
            Color clubFill = new Color(
                Mathf.Clamp01(0.08f + clubBase.r * 0.42f),
                Mathf.Clamp01(0.09f + clubBase.g * 0.42f),
                Mathf.Clamp01(0.09f + clubBase.b * 0.42f), 0.96f);

            float minFs = Mathf.Max(15f, 12f / PpPanelScale());
            bool compact720 = minFs > 15.8f;
            float tagFs = minFs;
            float pitchNameFs = Mathf.Max(16.25f, minFs);
            float bodyFs = Mathf.Max(16.5f, minFs);
            float circleD = Mathf.Max(29.5f, Mathf.Round(minFs * 1.98f));
            float baseRowH = 23f;
            float initPitchH = 525f;

            var s = _sqLook = new SubQLookState
            {
                Body = body,
                Look = eff,
                Thin = thin,
                Compact720 = compact720,
                CircleD = circleD,
                AppliedRowH = baseRowH,
                AppliedPitchH = initPitchH,
                ClubRing = clubRing,
                ClubFill = clubFill,
                LowCondListCol = eff.Light ? SqListLowCondLight : SqListLowCondDark,
                QueueTextCol = eff.Light ? SqGreenDarkText : SqGreenBright,
                RateHighCol = eff.Light ? new Color(0.10f, 0.50f, 0.25f, 1f) : new Color(0.40f, 0.89f, 0.56f, 1f),
                RateMidCol = eff.Accent,
                RateLowCol = eff.Light ? new Color(0.76f, 0.28f, 0.12f, 1f) : new Color(0.93f, 0.52f, 0.30f, 1f),
                SendIdleBg = eff.Light ? new Color(0.84f, 0.81f, 0.75f, 1f) : new Color(0.21f, 0.22f, 0.24f, 0.96f),
                SendIdleFg = eff.Dim
            };

            body.pickingMode = PickingMode.Ignore;
            body.style.position = new StyleEnum<Position>(Position.Relative);
            body.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            body.style.flexGrow = new StyleFloat(1f);
            body.style.flexShrink = new StyleFloat(1f);
            Try(() => body.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));

            // ── Main 2-column split: Left Pitch (~270x470 @1080p) + Right List ──
            var mainRow = SqRow();
            mainRow.style.alignItems = new StyleEnum<Align>(Align.Stretch);
            mainRow.style.flexGrow = new StyleFloat(1f);
            mainRow.style.flexShrink = new StyleFloat(1f);

            // 1. Left Pitch (explicit pixel height kept synced with list so Yoga % children always resolve)
            var pitch = s.PitchBox = new VisualElement { pickingMode = PickingMode.Ignore };
            pitch.style.position = new StyleEnum<Position>(Position.Relative);
            pitch.style.width = new StyleLength(Length.Percent(compact720 ? 49.0f : 47.0f));
            pitch.style.minWidth = new StyleLength(246f);
            pitch.style.height = new StyleLength(initPitchH);
            pitch.style.minHeight = new StyleLength(380f);
            pitch.style.flexShrink = new StyleFloat(1f);
            pitch.style.backgroundColor = new StyleColor(SqTurfA);
            SqBorder(pitch, 1f, new Color(1f, 1f, 1f, 0.22f));
            Round(pitch, 4f);
            Try(() => pitch.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden));

            // Alternating dark turf stripes (10 bands, pure VisualElement)
            var stripesLayer = SqAbsFill();
            stripesLayer.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            for (int i = 0; i < 10; i++)
            {
                var band = new VisualElement { pickingMode = PickingMode.Ignore };
                band.style.flexGrow = new StyleFloat(1f);
                band.style.backgroundColor = new StyleColor((i & 1) == 0 ? SqTurfA : SqTurfB);
                stripesLayer.Add(band);
            }
            pitch.Add(stripesLayer);

            // White pitch markings: inner touchline + top penalty box + bottom penalty box + halfway line
            var touchline = new VisualElement { pickingMode = PickingMode.Ignore };
            touchline.style.position = new StyleEnum<Position>(Position.Absolute);
            touchline.style.left = new StyleLength(Length.Percent(4.0f));
            touchline.style.right = new StyleLength(Length.Percent(4.0f));
            touchline.style.top = new StyleLength(Length.Percent(2.4f));
            touchline.style.bottom = new StyleLength(Length.Percent(2.4f));
            SqBorder(touchline, 1f, SqPitchLine);

            var halfLine = new VisualElement { pickingMode = PickingMode.Ignore };
            halfLine.style.position = new StyleEnum<Position>(Position.Absolute);
            halfLine.style.left = new StyleLength(0f);
            halfLine.style.right = new StyleLength(0f);
            halfLine.style.top = new StyleLength(Length.Percent(50f));
            halfLine.style.height = new StyleLength(1f);
            halfLine.style.backgroundColor = new StyleColor(SqPitchLine);
            touchline.Add(halfLine);

            var topBox = new VisualElement { pickingMode = PickingMode.Ignore };
            topBox.style.position = new StyleEnum<Position>(Position.Absolute);
            topBox.style.left = new StyleLength(Length.Percent(23f));
            topBox.style.width = new StyleLength(Length.Percent(54f));
            topBox.style.top = new StyleLength(0f);
            topBox.style.height = new StyleLength(Length.Percent(15.5f));
            topBox.style.borderLeftWidth = topBox.style.borderRightWidth = topBox.style.borderBottomWidth = new StyleFloat(1f);
            topBox.style.borderLeftColor = topBox.style.borderRightColor = topBox.style.borderBottomColor = new StyleColor(SqPitchLine);
            touchline.Add(topBox);

            var botBox = new VisualElement { pickingMode = PickingMode.Ignore };
            botBox.style.position = new StyleEnum<Position>(Position.Absolute);
            botBox.style.left = new StyleLength(Length.Percent(23f));
            botBox.style.width = new StyleLength(Length.Percent(54f));
            botBox.style.bottom = new StyleLength(0f);
            botBox.style.height = new StyleLength(Length.Percent(15.5f));
            botBox.style.borderLeftWidth = botBox.style.borderRightWidth = botBox.style.borderTopWidth = new StyleFloat(1f);
            botBox.style.borderLeftColor = botBox.style.borderRightColor = botBox.style.borderTopColor = new StyleColor(SqPitchLine);
            touchline.Add(botBox);

            pitch.Add(touchline);

            // Pitch player node layer (zero-sized % anchor + centered fixed-width column)
            var nodesLayer = SqAbsFill();
            const float nodeBoxW = 136f;
            float greenSlotTop = -(Mathf.Ceil(tagFs * 1.32f) + 3f);
            float dropSlotTop = -(Mathf.Ceil(pitchNameFs * 1.36f) + 5f);
            float nameRowH = Mathf.Ceil(pitchNameFs * 1.25f);
            float strikeTop = Mathf.Round(nameRowH * 0.52f);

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
                box.style.top = new StyleLength(-circleD * 0.5f);
                box.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => box.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));

                // Top floating pill slots using explicit pixel offsets (safe in Yoga Auto-height column)
                var gSlot = s.PitchGreenSlots[i] = SqRow();
                gSlot.style.position = new StyleEnum<Position>(Position.Absolute);
                gSlot.style.left = gSlot.style.right = new StyleLength(0f);
                gSlot.style.top = new StyleLength(greenSlotTop);
                Try(() => gSlot.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                gSlot.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                var gPill = SqRow();
                gPill.style.backgroundColor = new StyleColor(SqGreenPill);
                Round(gPill, 8f);
                Pad(gPill, 5f, 1f);
                gPill.Add(MakeSqUpArrow(SqGreenInk));
                var gLbl = s.PitchGreenLbls[i] = SqLabel("", tagFs, SqGreenInk, bold: true);
                gPill.Add(gLbl);
                gSlot.Add(gPill);
                box.Add(gSlot);

                var dSlot = s.PitchDropSlots[i] = SqRow();
                dSlot.style.position = new StyleEnum<Position>(Position.Absolute);
                dSlot.style.left = dSlot.style.right = new StyleLength(0f);
                dSlot.style.top = new StyleLength(dropSlotTop);
                Try(() => dSlot.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                dSlot.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                var dPill = SqRow();
                dPill.style.backgroundColor = new StyleColor(SqAmberPill);
                Round(dPill, 9f);
                Pad(dPill, 7f, 2f);
                dPill.Add(MakeSqUpArrow(SqAmberInk));
                var dLbl = s.PitchDropLbls[i] = SqLabel("", pitchNameFs, SqAmberInk, bold: true);
                dPill.Add(dLbl);
                dSlot.Add(dPill);
                box.Add(dSlot);

                // Circle with Dot + corner injury/card chips
                var circle = s.PitchCircles[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                circle.style.position = new StyleEnum<Position>(Position.Relative);
                circle.style.width = circle.style.height = new StyleLength(circleD);
                circle.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => circle.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                Try(() => circle.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));
                Round(circle, circleD * 0.5f);
                SqBorder(circle, 2f, clubRing);
                circle.style.backgroundColor = new StyleColor(clubFill);

                var dotLbl = s.PitchDotLbls[i] = SqLabel("", tagFs, Color.white, bold: true);
                Try(() => dotLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                Try(() => dotLbl.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));
                Try(() => dotLbl.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip));
                circle.Add(dotLbl);

                var pCard = s.PitchCards[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                pCard.style.position = new StyleEnum<Position>(Position.Absolute);
                pCard.style.left = new StyleLength(-4f);
                pCard.style.top = new StyleLength(-2f);
                pCard.style.width = new StyleLength(7f);
                pCard.style.height = new StyleLength(10f);
                Round(pCard, 1.5f);
                pCard.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                circle.Add(pCard);

                var pInj = s.PitchInj[i] = SqLabel("+", tagFs, Color.white, bold: true);
                pInj.style.position = new StyleEnum<Position>(Position.Absolute);
                pInj.style.right = new StyleLength(-6f);
                pInj.style.top = new StyleLength(-3f);
                pInj.style.width = pInj.style.height = new StyleLength(13f);
                pInj.style.backgroundColor = new StyleColor(SqInjOrange);
                Round(pInj, 2.5f);
                Try(() => pInj.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                pInj.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                circle.Add(pInj);

                box.Add(circle);

                // Short name row (explicit height so strikethrough bar bisects glyph center reliably)
                var nameWrap = SqRow();
                nameWrap.style.position = new StyleEnum<Position>(Position.Relative);
                nameWrap.style.height = new StyleLength(nameRowH);
                nameWrap.style.marginTop = new StyleLength(1f);
                var nmLbl = s.PitchNameLbls[i] = SqLabel("", pitchNameFs, SqPitchText, bold: true);
                Try(() => nmLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                var strike = s.PitchStrikes[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                strike.style.position = new StyleEnum<Position>(Position.Absolute);
                strike.style.left = strike.style.right = new StyleLength(0f);
                strike.style.top = new StyleLength(strikeTop);
                strike.style.height = new StyleLength(1.5f);
                strike.style.backgroundColor = new StyleColor(SqGreyCircleText);
                strike.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                nameWrap.Add(nmLbl);
                nameWrap.Add(strike);
                box.Add(nameWrap);

                // Cond% · Rating sub-pill
                var statPill = SqRow();
                statPill.style.backgroundColor = new StyleColor(SqPitchStatBg);
                Round(statPill, 3f);
                Pad(statPill, compact720 ? 3f : 4f, 0.5f);
                var cLbl = s.PitchCondLbls[i] = SqLabel("", tagFs, SqPitchSubText, bold: false);
                var rLbl = s.PitchRateLbls[i] = SqLabel("", tagFs, SqPitchSubText, bold: false);
                statPill.Add(cLbl);
                statPill.Add(rLbl);
                box.Add(statPill);

                anchor.Add(box);
                nodesLayer.Add(anchor);
            }
            pitch.Add(nodesLayer);

            // Bottom-left pitch yellow banner while hovering a DropOn target: '놓으면 Reach ↔ Dodoo 대기'
            var dropBanner = s.DropBanner = SqRow();
            dropBanner.style.position = new StyleEnum<Position>(Position.Absolute);
            dropBanner.style.left = new StyleLength(5f);
            dropBanner.style.bottom = new StyleLength(5f);
            dropBanner.style.backgroundColor = new StyleColor(SqAmberPill);
            Round(dropBanner, 3.5f);
            Pad(dropBanner, 7f, 2f);
            dropBanner.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            s.DropOutLbl = SqLabel("", tagFs, SqAmberInk, bold: true);
            s.DropInLbl = SqLabel("", tagFs, SqAmberInk, bold: true);
            dropBanner.Add(s.DropOutLbl);
            dropBanner.Add(MakeSqSwapArrow(SqAmberInk));
            dropBanner.Add(s.DropInLbl);
            pitch.Add(dropBanner);

            mainRow.Add(pitch);

            // 2. Right Player List: header '자리 | 선수 | 체력 | 평점', groups '선발' / '후보', row height 23
            float posW = Mathf.Max(66f, Mathf.Ceil(minFs * 4.30f));
            float condW = Mathf.Max(40f, Mathf.Ceil(minFs * 2.40f));
            float rateW = Mathf.Max(36f, Mathf.Ceil(minFs * 2.20f));

            var list = s.ListBox = SqCol();
            list.style.flexGrow = new StyleFloat(1f);
            list.style.flexShrink = new StyleFloat(1f);
            list.style.minWidth = new StyleLength(0f);
            list.style.marginLeft = new StyleLength(compact720 ? 8f : 10f);
            Try(() => list.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden));

            var colHdr = SqRow();
            colHdr.style.height = new StyleLength(22f);
            colHdr.style.flexShrink = new StyleFloat(0f);
            Pad(colHdr, 4f, 0f);
            colHdr.style.borderBottomWidth = new StyleFloat(1f);
            colHdr.style.borderBottomColor = new StyleColor(eff.Divider);

            var hPos = SqLabel("자리", tagFs, eff.Dim, bold: true);
            hPos.style.width = new StyleLength(posW);
            hPos.style.flexShrink = new StyleFloat(0f);
            var hName = SqLabel("선수", tagFs, eff.Dim, bold: true);
            hName.style.flexGrow = new StyleFloat(1f);
            hName.style.flexShrink = new StyleFloat(1f);
            var hCond = SqLabel("체력", tagFs, eff.Dim, bold: true);
            hCond.style.width = new StyleLength(condW);
            hCond.style.flexShrink = new StyleFloat(0f);
            Try(() => hCond.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            var hRate = SqLabel("평점", tagFs, eff.Accent, bold: true);
            hRate.style.width = new StyleLength(rateW);
            hRate.style.marginLeft = new StyleLength(4f);
            hRate.style.flexShrink = new StyleFloat(0f);
            Try(() => hRate.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));
            colHdr.Add(hPos);
            colHdr.Add(hName);
            colHdr.Add(hCond);
            colHdr.Add(hRate);
            list.Add(colHdr);

            var stHdr = s.StarterHdr = SqRow();
            stHdr.style.height = new StyleLength(20f);
            stHdr.style.flexShrink = new StyleFloat(0f);
            Pad(stHdr, 4f, 0f);
            stHdr.Add(SqLabel("선발", tagFs, eff.Accent, bold: true));
            list.Add(stHdr);

            for (int r = 0; r < SqMaxRows; r++)
            {
                var bHdr = s.RowBenchHdrs[r] = SqRow();
                bHdr.style.height = new StyleLength(21f);
                bHdr.style.marginTop = new StyleLength(2f);
                bHdr.style.flexShrink = new StyleFloat(0f);
                Pad(bHdr, 4f, 0f);
                bHdr.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                bHdr.Add(SqLabel("후보", tagFs, eff.Accent, bold: true));
                list.Add(bHdr);

                var row = s.ListRows[r] = SqRow();
                row.style.height = new StyleLength(baseRowH);
                row.style.minHeight = new StyleLength(0f);
                row.style.flexShrink = new StyleFloat(1f);
                Pad(row, 4f, 0f);
                Round(row, 2.5f);
                row.style.borderBottomWidth = new StyleFloat(1f);
                row.style.borderBottomColor = new StyleColor(new Color(eff.Divider.r, eff.Divider.g, eff.Divider.b, 0.55f));
                row.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                var rPos = s.RowPosLbls[r] = SqLabel("", tagFs, eff.Dim, bold: false);
                rPos.style.width = new StyleLength(posW);
                rPos.style.paddingRight = new StyleLength(4f);
                rPos.style.flexShrink = new StyleFloat(0f);

                var nameCell = SqRow();
                nameCell.style.flexGrow = new StyleFloat(1f);
                nameCell.style.flexShrink = new StyleFloat(1f);
                nameCell.style.minWidth = new StyleLength(0f);

                var rName = s.RowNameLbls[r] = SqLabel("", bodyFs, eff.Text, bold: true);
                rName.style.flexShrink = new StyleFloat(1f);

                var rInj = s.RowInjLbls[r] = SqLabel("+", tagFs, Color.white, bold: true);
                rInj.style.width = rInj.style.height = new StyleLength(14f);
                rInj.style.marginLeft = new StyleLength(5f);
                rInj.style.flexShrink = new StyleFloat(0f);
                rInj.style.backgroundColor = new StyleColor(SqInjOrange);
                Round(rInj, 2.5f);
                Try(() => rInj.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                rInj.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                var rCard = s.RowCards[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                rCard.style.width = new StyleLength(7f);
                rCard.style.height = new StyleLength(10f);
                rCard.style.marginLeft = new StyleLength(5f);
                rCard.style.flexShrink = new StyleFloat(0f);
                Round(rCard, 1.5f);
                rCard.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                var rWait = s.RowWaitLbls[r] = SqLabel("대기", tagFs, s.QueueTextCol, bold: true);
                rWait.style.marginLeft = new StyleLength(6f);
                rWait.style.flexShrink = new StyleFloat(0f);
                rWait.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                nameCell.Add(rName);
                nameCell.Add(rInj);
                nameCell.Add(rCard);
                nameCell.Add(rWait);

                var rCond = s.RowCondLbls[r] = SqLabel("", bodyFs, eff.Text, bold: false);
                rCond.style.width = new StyleLength(condW);
                rCond.style.flexShrink = new StyleFloat(0f);
                Try(() => rCond.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));

                var rRate = s.RowRateLbls[r] = SqLabel("–", bodyFs, eff.Accent, bold: true);
                rRate.style.width = new StyleLength(rateW);
                rRate.style.marginLeft = new StyleLength(4f);
                rRate.style.flexShrink = new StyleFloat(0f);
                Try(() => rRate.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));

                row.Add(rPos);
                row.Add(nameCell);
                row.Add(rCond);
                row.Add(rRate);
                list.Add(row);
            }

            mainRow.Add(list);
            body.Add(mainRow);

            // ── 3. Bottom Bar: Left = Queue pills / Hint / Block, Right = 보내기 (n명) + caption ──
            var botBar = SqRow();
            botBar.style.flexShrink = new StyleFloat(0f);
            botBar.style.marginTop = new StyleLength(6f);
            botBar.style.paddingTop = new StyleLength(6f);
            botBar.style.paddingBottom = new StyleLength(2f);
            botBar.style.minHeight = new StyleLength(Mathf.Max(46f, minFs * 2.85f));
            botBar.style.borderTopWidth = new StyleFloat(1f);
            botBar.style.borderTopColor = new StyleColor(eff.Divider);

            var botLeft = SqCol();
            botLeft.style.flexGrow = new StyleFloat(1f);
            botLeft.style.flexShrink = new StyleFloat(1f);
            botLeft.style.minWidth = new StyleLength(0f);
            botLeft.style.marginRight = new StyleLength(10f);
            Try(() => botLeft.style.justifyContent = new StyleEnum<Justify>(Justify.Center));

            var qRow = s.QueueRow = SqRow();
            Try(() => qRow.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap));
            qRow.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            for (int q = 0; q < SqMaxQueue; q++)
            {
                var pill = s.QueuePills[q] = SqRow();
                pill.style.marginRight = new StyleLength(6f);
                pill.style.marginBottom = new StyleLength(2f);
                pill.style.backgroundColor = new StyleColor(SqGreenQueueBg);
                SqBorder(pill, 1f, SqGreenQueueEdge);
                Round(pill, 4f);
                pill.style.paddingLeft = new StyleLength(7f);
                pill.style.paddingRight = new StyleLength(3f);
                pill.style.paddingTop = pill.style.paddingBottom = new StyleLength(1.5f);
                pill.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                var qOut = s.QueueOutLbls[q] = SqLabel("", bodyFs, s.QueueTextCol, bold: true);
                var qIn = s.QueueInLbls[q] = SqLabel("", bodyFs, s.QueueTextCol, bold: true);
                var rmBox = s.QueueRemoveBoxes[q] = SqRow();
                rmBox.style.marginLeft = new StyleLength(5f);
                rmBox.style.paddingLeft = rmBox.style.paddingRight = new StyleLength(4f);
                var rmLbl = s.QueueRmLbls[q] = SqLabel("×", bodyFs, eff.Dim, bold: true);
                rmBox.Add(rmLbl);

                pill.Add(qOut);
                pill.Add(MakeSqRightArrow(s.QueueTextCol));
                pill.Add(qIn);
                pill.Add(rmBox);
                qRow.Add(pill);
            }
            botLeft.Add(qRow);

            var stRow = s.StatusRow = SqRow();
            Try(() => stRow.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap));
            s.BlockLbl = SqLabel("", bodyFs, eff.CancelEdge, bold: true);
            s.BlockLbl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            s.HintLbl = SqLabel("", bodyFs, eff.Dim, bold: false);
            AllowSqWrap(s.HintLbl);
            stRow.Add(s.BlockLbl);
            stRow.Add(s.HintLbl);
            botLeft.Add(stRow);

            var botRight = SqCol();
            botRight.style.flexShrink = new StyleFloat(0f);
            botRight.style.alignItems = new StyleEnum<Align>(Align.FlexEnd);
            Try(() => botRight.style.justifyContent = new StyleEnum<Justify>(Justify.Center));

            var sendBtn = s.SendBtn = SqRow();
            sendBtn.style.minWidth = new StyleLength(Mathf.Max(110f, minFs * 7.1f));
            sendBtn.style.height = new StyleLength(Mathf.Max(29f, minFs + 12f));
            Try(() => sendBtn.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Pad(sendBtn, 12f, 0f);
            Round(sendBtn, 4f);
            SqBorder(sendBtn, 1f, eff.Border);
            sendBtn.style.backgroundColor = new StyleColor(s.SendIdleBg);
            s.SendLbl = SqLabel("보내기 (0명)", bodyFs, s.SendIdleFg, bold: true);
            Try(() => s.SendLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            sendBtn.Add(s.SendLbl);

            s.SendSubLbl = SqLabel("다음 멈춤 때 FM 에 들어감", tagFs, eff.Dim, bold: false);
            s.SendSubLbl.style.marginTop = new StyleLength(2f);
            s.SendSubLbl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

            botRight.Add(sendBtn);
            botRight.Add(s.SendSubLbl);

            botBar.Add(botLeft);
            botBar.Add(botRight);
            body.Add(botBar);

            // ── 4. Semi-transparent floating ghost pill under cursor while dragging ──
            var ghost = s.GhostPill = SqRow();
            ghost.style.position = new StyleEnum<Position>(Position.Absolute);
            ghost.style.left = ghost.style.top = new StyleLength(0f);
            ghost.style.opacity = new StyleFloat(0.88f);
            ghost.style.backgroundColor = new StyleColor(SqGhostBg);
            SqBorder(ghost, 1.5f, SqAmberPill);
            Round(ghost, 11f);
            Pad(ghost, 9f, 3f);
            ghost.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            s.GhostPosLbl = SqLabel("", tagFs, SqAmberPill, bold: true);
            s.GhostPosLbl.style.marginRight = new StyleLength(5f);
            s.GhostNameLbl = SqLabel("", bodyFs, Color.white, bold: true);
            ghost.Add(s.GhostPosLbl);
            ghost.Add(s.GhostNameLbl);
            body.Add(ghost);

            EnforceSqIgnore(body);
        }

        private void SubQLookDraw(SubQModel m)
        {
            var s = _sqLook;
            if (s == null || m == null) return;
            if (m.Version == s.Version)
            {
                SubQLookSyncDrag(m, moveGhost: false);
                return;
            }
            s.Version = m.Version;

            var rows = m.Rows;
            int totalRows = rows != null ? Math.Min(rows.Count, SqMaxRows) : 0;
            s.RowCount = totalRows;

            // Smoothly adjust list row height only when extra reserves exceed 20 rows
            float minFs = Mathf.Max(15f, 12f / PpPanelScale());
            float wantRowH = totalRows <= 20 ? 23f : Mathf.Max(minFs + 1.5f, 460f / totalRows);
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
            string pitchRateSep = s.Compact720 ? "·" : " · ";

            for (int r = 0; r < SqMaxRows; r++)
            {
                if (r >= totalRows || rows[r] == null)
                {
                    SetSqDisplay(s.RowBenchHdrs[r], false);
                    SetSqDisplay(s.ListRows[r], false);
                    s.RowNames[r] = s.RowShorts[r] = s.RowPosRaw[r] = null;
                    continue;
                }

                SubQRow row = rows[r];
                bool showBenchHdr = !row.Starter && !benchHdrPlaced;
                if (showBenchHdr) benchHdrPlaced = true;
                SetSqDisplay(s.RowBenchHdrs[r], showBenchHdr);
                SetSqDisplay(s.ListRows[r], true);

                string fullName = row.Name ?? "";
                string shortName = !string.IsNullOrEmpty(row.Short) ? row.Short : fullName;
                string pos = row.Pos ?? "";

                s.RowNames[r] = fullName;
                s.RowShorts[r] = shortName;
                s.RowPosRaw[r] = pos;
                s.RowPicked[r] = row.Picked;
                s.RowDim[r] = row.Dim;

                bool hasPair = !string.IsNullOrEmpty(row.PairWith);
                bool benchQueued = !row.Starter && (hasPair || IsSqQueuedIncoming(m.Queue, shortName));
                s.RowQueued[r] = benchQueued;

                SetSqText(s.RowPosLbls[r], ref s.RowPosCache[r], pos);
                SetSqText(s.RowNameLbls[r], ref s.RowNameCache[r], shortName);
                SetSqDisplay(s.RowInjLbls[r], row.Injured);

                bool showCard = row.Sent || row.Booked;
                SetSqDisplay(s.RowCards[r], showCard);
                if (showCard)
                    s.RowCards[r].style.backgroundColor = new StyleColor(row.Sent ? SqSentRed : SqBookYellow);

                SetSqDisplay(s.RowWaitLbls[r], !row.Starter && benchQueued);

                string condTxt = row.Cond >= 0 && row.Cond <= 100 ? SqCondPlain[row.Cond]
                    : row.Cond > 100 ? row.Cond.ToString(CultureInfo.InvariantCulture) : "–";
                SetSqText(s.RowCondLbls[r], ref s.RowCondCache[r], condTxt);
                Color condCol = row.Cond >= 0 && row.Cond < 88 ? s.LowCondListCol : (row.Cond >= 0 ? s.Look.Text : s.Look.Dim);
                s.RowCondLbls[r].style.color = new StyleColor(condCol);

                bool hasRate = row.Starter && row.Rating > 0f;
                string rateTxt = hasRate ? row.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "–";
                SetSqText(s.RowRateLbls[r], ref s.RowRateCache[r], rateTxt);
                Color rateCol = !hasRate ? new Color(s.Look.Accent.r, s.Look.Accent.g, s.Look.Accent.b, 0.65f)
                    : row.Rating >= 7.5f ? s.RateHighCol
                    : row.Rating < 6.4f ? s.RateLowCol
                    : s.RateMidCol;
                s.RowRateLbls[r].style.color = new StyleColor(rateCol);

                bool isDraggingRow = !string.IsNullOrEmpty(m.DragName) && fullName == m.DragName;
                ApplySqRowVisual(s, r, isDraggingRow);

                // Pitch node placement for on-pitch rows (X,Y in 0..1)
                if (row.X >= 0f && row.Y >= 0f && pIdx < SqMaxPitch)
                {
                    int pi = pIdx++;
                    s.PitchNames[pi] = fullName;
                    s.PitchShorts[pi] = shortName;
                    s.PitchPairWith[pi] = row.PairWith;
                    s.PitchRowIndex[pi] = r;
                    s.PitchDim[pi] = row.Dim;
                    s.PitchSent[pi] = row.Sent;

                    string dot = !string.IsNullOrEmpty(row.Dot) ? row.Dot : ShortSqDot(pos);
                    s.PitchIsGk[pi] = string.Equals(dot, "GK", StringComparison.OrdinalIgnoreCase);

                    SetSqDisplay(s.PitchAnchors[pi], true);
                    float cxPct = Mathf.Clamp(row.X, 0.085f, 0.915f) * 100f;
                    float cyPct = Mathf.Clamp(row.Y, 0.080f, 0.885f) * 100f;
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

                    SetSqText(s.PitchDotLbls[pi], ref s.PitchDotCache[pi], dot);
                    SetSqText(s.PitchNameLbls[pi], ref s.PitchNameCache[pi], SqPitchName(shortName));   // subq-pitch-name-v1 (PC 1e5: 'Tomoki IwataMax Bird' overlap): surname only on the pitch
                    SetSqDisplay(s.PitchInj[pi], row.Injured);
                    SetSqDisplay(s.PitchCards[pi], showCard);
                    if (showCard)
                        s.PitchCards[pi].style.backgroundColor = new StyleColor(row.Sent ? SqSentRed : SqBookYellow);

                    string pCond = row.Cond >= 0 && row.Cond <= 100 ? SqCondPct[row.Cond]
                        : row.Cond > 100 ? row.Cond.ToString(CultureInfo.InvariantCulture) + "%" : "–";
                    SetSqText(s.PitchCondLbls[pi], ref s.PitchCondCache[pi], pCond);
                    s.PitchCondLbls[pi].style.color = new StyleColor(row.Cond >= 0 && row.Cond < 88 ? SqPitchLowCond : SqPitchSubText);

                    string pRate = row.Rating > 0f ? pitchRateSep + row.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "";
                    SetSqText(s.PitchRateLbls[pi], ref s.PitchRateCache[pi], pRate);

                    bool isDrop = !string.IsNullOrEmpty(m.DropOn) && fullName == m.DropOn;
                    s.PitchMode[pi] = 0; // force clean sync on Version bump
                    ApplySqPitchNodeVisual(s, pi, isDrop);
                }
            }

            float wantPitchH = Mathf.Max(460f, 22f + (anyStarter ? 20f : 0f) + (benchHdrPlaced ? 23f : 0f) + totalRows * wantRowH);
            if (Mathf.Abs(wantPitchH - s.AppliedPitchH) > 0.5f)
            {
                s.AppliedPitchH = wantPitchH;
                s.PitchBox.style.height = new StyleLength(wantPitchH);
            }

            s.PitchCount = pIdx;
            for (int pi = pIdx; pi < SqMaxPitch; pi++)
            {
                SetSqDisplay(s.PitchAnchors[pi], false);
                s.PitchNames[pi] = s.PitchShorts[pi] = s.PitchPairWith[pi] = null;
                s.PitchRowIndex[pi] = -1;
                s.PitchMode[pi] = 0;
            }

            // Bottom queue pills & Block / Hint status
            int qCnt = m.Queue != null ? Math.Min(m.Queue.Count, SqMaxQueue) : 0;
            s.QueueCount = qCnt;
            bool hasBlock = !string.IsNullOrEmpty(m.Block);

            bool showPills = qCnt > 0;
            SetSqDisplay(s.QueueRow, showPills);
            for (int q = 0; q < SqMaxQueue; q++)
            {
                bool show = showPills && q < qCnt;
                SetSqDisplay(s.QueuePills[q], show);
                if (!show) continue;
                var pair = m.Queue[q];
                SetSqText(s.QueueOutLbls[q], ref s.QueueOutCache[q], pair.OutShort ?? "");
                SetSqText(s.QueueInLbls[q], ref s.QueueInCache[q], pair.InShort ?? "");
                SetSqDisplay(s.QueueRemoveBoxes[q], !m.Sending);
            }

            if (hasBlock)
            {
                SetSqDisplay(s.StatusRow, true);
                SetSqDisplay(s.BlockLbl, true);
                SetSqText(s.BlockLbl, ref s.BlockCache, m.Block);
                string tail = qCnt > 0 ? " · 대기 " + ScoreText(qCnt) + "명은 남아 있음"
                    : (!string.IsNullOrEmpty(m.Hint) && m.Hint != m.Block ? " · " + m.Hint : "");
                SetSqDisplay(s.HintLbl, tail.Length > 0);
                SetSqText(s.HintLbl, ref s.HintCache, tail);
            }
            else if (qCnt > 0 && !m.Sending)
            {
                SetSqDisplay(s.BlockLbl, false);
                SetSqDisplay(s.StatusRow, false);
            }
            else
            {
                SetSqDisplay(s.StatusRow, true);
                SetSqDisplay(s.BlockLbl, false);
                string hint = !string.IsNullOrEmpty(m.Hint) ? m.Hint : "후보를 끌어 경기장 선수에 놓으세요";
                SetSqDisplay(s.HintLbl, true);
                SetSqText(s.HintLbl, ref s.HintCache, hint);
            }

            // Send button ('보내기 (n명)') + sub-caption ('다음 멈춤 때 FM 에 들어감')
            bool canSend = !m.Sending && !hasBlock && qCnt > 0;
            string sendCap = qCnt >= 0 && qCnt < SqSendCaptions.Length
                ? SqSendCaptions[qCnt]
                : "보내기 (" + ScoreText(qCnt) + "명)";
            SetSqText(s.SendLbl, ref s.SendCache, sendCap);
            if (canSend != s.SendCan)
            {
                s.SendCan = canSend;
                s.SendBtn.style.backgroundColor = new StyleColor(canSend ? s.Look.Accent : s.SendIdleBg);
                SqBorder(s.SendBtn, 1f, canSend ? s.Look.Accent : s.Look.Border);
                s.SendLbl.style.color = new StyleColor(canSend ? SqAmberInk : s.SendIdleFg);
            }
            SetSqDisplay(s.SendSubLbl, canSend);

            s.LastDragName = null;
            s.LastDropOn = null;
            SubQLookSyncDrag(m, moveGhost: !string.IsNullOrEmpty(m.DragName));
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
                            dragShort = s.RowShorts[r];
                            dragPos = s.RowPosRaw[r];
                            break;
                        }
                    }
                    dragShort ??= dragName;
                    dragPos ??= "";
                }
                s.LastDragShort = dragShort;
                s.LastDragPos = dragPos;

                // Update list row drag band highlight
                for (int r = 0; r < s.RowCount; r++)
                    ApplySqRowVisual(s, r, dragName != null && s.RowNames[r] == dragName);

                // Update ghost pill visibility & text
                SetSqDisplay(s.GhostPill, dragName != null);
                if (dragName != null)
                {
                    SetSqDisplay(s.GhostPosLbl, !string.IsNullOrEmpty(dragPos));
                    SetSqText(s.GhostPosLbl, ref s.GhostPosCache, dragPos ?? "");
                    SetSqText(s.GhostNameLbl, ref s.GhostNameCache, dragShort);
                }

                // Update pitch DropOn emphasis + bottom banner '놓으면 Reach ↔ Dodoo 대기'
                string dropShort = null;
                for (int pi = 0; pi < s.PitchCount; pi++)
                {
                    bool isDrop = dropOn != null && s.PitchNames[pi] == dropOn;
                    if (isDrop) dropShort = s.PitchShorts[pi];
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

            // Per-frame lightweight ghost translation (only 2 float style writes, 0 allocations)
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
            if (s.QueueRow != null && s.QueueRow.style.display == DisplayStyle.Flex)
            {
                for (int q = 0; q < s.QueueCount; q++)
                {
                    var rm = s.QueueRemoveBoxes[q];
                    if (rm == null || rm.style.display == DisplayStyle.None) continue;
                    Rect wb = rm.worldBound;
                    if (wb.width > 1f && panelPos.x >= wb.xMin - 3f && panelPos.x <= wb.xMax + 3f &&
                        panelPos.y >= wb.yMin - 3f && panelPos.y <= wb.yMax + 3f)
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

            // 3. Pitch circles (radius + 6 margin, closest circle center wins)
            int bestPitchRow = -1;
            string bestPitchName = null;
            float bestD2 = float.MaxValue;
            for (int pi = 0; pi < s.PitchCount; pi++)
            {
                var c = s.PitchCircles[pi];
                if (c == null) continue;
                Rect wb = c.worldBound;
                if (wb.width <= 1f) continue;
                float r = wb.width * 0.5f + 6f;
                float dx = panelPos.x - wb.center.x, dy = panelPos.y - wb.center.y;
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

        // ── Internal visual state & pixel-arrow builders ───────────────────

        private static void ApplySqRowVisual(SubQLookState s, int r, bool dragging)
        {
            byte mode = dragging ? (byte)5
                : s.RowPicked[r] ? (byte)4
                : s.RowQueued[r] ? (byte)3
                : s.RowDim[r] ? (byte)2 : (byte)1;

            if (s.RowVisualMode[r] == mode) return;
            s.RowVisualMode[r] = mode;

            var rowEl = s.ListRows[r];
            Color div = new Color(s.Look.Divider.r, s.Look.Divider.g, s.Look.Divider.b, 0.55f);

            if (mode == 5) // Dragging source row: yellow band
            {
                rowEl.style.backgroundColor = new StyleColor(SqDragRowBg);
                SqRowBorder(rowEl, 0f, Color.clear, 1f, s.Look.Accent);
                rowEl.style.opacity = new StyleFloat(1f);
            }
            else if (mode == 4) // Picked row: 1.5 px yellow border
            {
                rowEl.style.backgroundColor = new StyleColor(SqPickRowBg);
                SqRowBorder(rowEl, 1.5f, s.Look.Accent, 1.5f, s.Look.Accent);
                rowEl.style.opacity = new StyleFloat(1f);
            }
            else if (mode == 3) // Queued incoming bench row: green band + readable opacity
            {
                rowEl.style.backgroundColor = new StyleColor(SqGreenRowBg);
                SqRowBorder(rowEl, 0f, Color.clear, 1f, div);
                rowEl.style.opacity = new StyleFloat(0.94f);
            }
            else if (mode == 2) // Dimmed (paired out / unavailable / sent off)
            {
                rowEl.style.backgroundColor = new StyleColor(Color.clear);
                SqRowBorder(rowEl, 0f, Color.clear, 1f, div);
                rowEl.style.opacity = new StyleFloat(0.42f);
            }
            else // Normal
            {
                rowEl.style.backgroundColor = new StyleColor(Color.clear);
                SqRowBorder(rowEl, 0f, Color.clear, 1f, div);
                rowEl.style.opacity = new StyleFloat(1f);
            }
        }

        private static void ApplySqPitchNodeVisual(SubQLookState s, int pi, bool isDropOn)
        {
            string pairWith = s.PitchPairWith[pi];
            bool hasPair = !string.IsNullOrEmpty(pairWith);
            bool strike = !isDropOn && (hasPair || s.PitchDim[pi]);

            if (isDropOn)
            {
                string dragTag = string.IsNullOrEmpty(s.LastDragPos)
                    ? (s.LastDragShort ?? "")
                    : (s.LastDragShort ?? "") + " (" + s.LastDragPos + ")";
                SetSqText(s.PitchDropLbls[pi], ref s.PitchDropCache[pi], dragTag);
            }
            else if (hasPair)
            {
                SetSqText(s.PitchGreenLbls[pi], ref s.PitchGreenCache[pi], pairWith);
            }

            SetSqDisplay(s.PitchDropSlots[pi], isDropOn);
            SetSqDisplay(s.PitchGreenSlots[pi], !isDropOn && hasPair);
            SetSqDisplay(s.PitchStrikes[pi], strike);

            byte mode = isDropOn ? (byte)4 : (hasPair || s.PitchDim[pi]) ? (byte)2 : s.PitchSent[pi] ? (byte)3 : (byte)1;
            if (s.PitchMode[pi] == mode) return;
            s.PitchMode[pi] = mode;

            var c = s.PitchCircles[pi];
            float d = isDropOn ? Mathf.Round(s.CircleD * 1.30f) : s.CircleD;
            c.style.width = c.style.height = new StyleLength(d);
            Round(c, d * 0.5f);
            s.PitchBoxes[pi].style.top = new StyleLength(-d * 0.5f);

            if (mode == 4) // DropOn: yellow 1.3x
            {
                c.style.backgroundColor = new StyleColor(SqAmberPill);
                SqBorder(c, 2.5f, SqAmberEdge);
                s.PitchDotLbls[pi].style.color = new StyleColor(SqAmberInk);
                s.PitchNameLbls[pi].style.color = new StyleColor(Color.white);
            }
            else if (mode == 2) // Paired / Dim: grey circle + strikethrough name
            {
                c.style.backgroundColor = new StyleColor(SqGreyCircleBg);
                SqBorder(c, 2f, SqGreyCircleEdge);
                s.PitchDotLbls[pi].style.color = new StyleColor(SqGreyCircleText);
                s.PitchNameLbls[pi].style.color = new StyleColor(SqGreyCircleText);
            }
            else if (mode == 3) // Sent off: red circle
            {
                c.style.backgroundColor = new StyleColor(SqSentCircleBg);
                SqBorder(c, 2f, SqSentRed);
                s.PitchDotLbls[pi].style.color = new StyleColor(Color.white);
                s.PitchNameLbls[pi].style.color = new StyleColor(SqGreyCircleText);
            }
            else // Normal active starter
            {
                bool gk = s.PitchIsGk[pi];
                c.style.backgroundColor = new StyleColor(gk ? SqGkCircleBg : s.ClubFill);
                SqBorder(c, 2f, gk ? s.Look.Accent : s.ClubRing);
                s.PitchDotLbls[pi].style.color = new StyleColor(Color.white);
                s.PitchNameLbls[pi].style.color = new StyleColor(SqPitchText);
            }
        }

        private static bool IsSqQueuedIncoming(List<(string OutShort, string InShort)> queue, string shortName)
        {
            if (queue == null || string.IsNullOrEmpty(shortName)) return false;
            for (int i = 0; i < queue.Count; i++)
                if (queue[i].InShort == shortName) return true;
            return false;
        }

        private static string ShortSqDot(string pos)
        {
            if (string.IsNullOrWhiteSpace(pos)) return "";
            string p = pos.Trim();
            int cut = p.IndexOfAny(new[] { '/', ',', ' ' });
            if (cut > 0) p = p.Substring(0, cut);
            return p.Length <= 3 ? p : p.Substring(0, 3);
        }

        private Label SqLabel(string text, float size, Color color, bool bold)
        {
            var l = GoalLabel(text, size, color, bold);
            l.pickingMode = PickingMode.Ignore;
            return l;
        }

        private static void AllowSqWrap(Label l)
        {
            Try(() => l.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal));
            Try(() => l.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));
            Try(() => l.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip));
        }

        private static void SetSqText(Label l, ref string cache, string val)
        {
            val ??= "";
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

        private static void SqRowBorder(VisualElement e, float sideW, Color sideCol, float botW, Color botCol)
        {
            e.style.borderTopWidth = e.style.borderLeftWidth = e.style.borderRightWidth = new StyleFloat(sideW);
            e.style.borderBottomWidth = new StyleFloat(botW);
            e.style.borderTopColor = e.style.borderLeftColor = e.style.borderRightColor = new StyleColor(sideCol);
            e.style.borderBottomColor = new StyleColor(botCol);
        }

        private static VisualElement SqPx(float x, float y, float w, float h, Color c)
        {
            var p = new VisualElement { pickingMode = PickingMode.Ignore };
            p.style.position = new StyleEnum<Position>(Position.Absolute);
            p.style.left = new StyleLength(x);
            p.style.top = new StyleLength(y);
            p.style.width = new StyleLength(w);
            p.style.height = new StyleLength(h);
            p.style.backgroundColor = new StyleColor(c);
            return p;
        }

        /// <summary>Font-independent upward arrow icon (↑) built from pixel VisualElements.</summary>
        private static VisualElement MakeSqUpArrow(Color c)
        {
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.position = new StyleEnum<Position>(Position.Relative);
            box.style.width = new StyleLength(9f);
            box.style.height = new StyleLength(10f);
            box.style.marginRight = new StyleLength(3f);
            box.style.flexShrink = new StyleFloat(0f);
            box.Add(SqPx(3.5f, 0.5f, 2f, 1.5f, c));
            box.Add(SqPx(2.0f, 2.0f, 5f, 1.5f, c));
            box.Add(SqPx(0.5f, 3.5f, 8f, 1.5f, c));
            box.Add(SqPx(3.5f, 2.0f, 2f, 7.5f, c));
            return box;
        }

        /// <summary>Font-independent rightward arrow icon (→) built from pixel VisualElements.</summary>
        private static VisualElement MakeSqRightArrow(Color c)
        {
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.position = new StyleEnum<Position>(Position.Relative);
            box.style.width = new StyleLength(11f);
            box.style.height = new StyleLength(9f);
            box.style.marginLeft = box.style.marginRight = new StyleLength(4f);
            box.style.flexShrink = new StyleFloat(0f);
            box.Add(SqPx(0.5f, 3.75f, 8.5f, 1.5f, c));
            box.Add(SqPx(6.0f, 1.0f, 1.5f, 7.0f, c));
            box.Add(SqPx(7.5f, 2.25f, 1.5f, 4.5f, c));
            box.Add(SqPx(9.0f, 3.5f, 1.5f, 2.0f, c));
            return box;
        }

        /// <summary>Font-independent bidirectional swap arrow icon (↔) built from pixel VisualElements.</summary>
        private static VisualElement MakeSqSwapArrow(Color c)
        {
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.position = new StyleEnum<Position>(Position.Relative);
            box.style.width = new StyleLength(14f);
            box.style.height = new StyleLength(9f);
            box.style.marginLeft = box.style.marginRight = new StyleLength(4f);
            box.style.flexShrink = new StyleFloat(0f);
            box.Add(SqPx(2.0f, 3.75f, 10.0f, 1.5f, c));
            box.Add(SqPx(0.5f, 3.5f, 1.5f, 2.0f, c));
            box.Add(SqPx(2.0f, 2.25f, 1.5f, 4.5f, c));
            box.Add(SqPx(3.5f, 1.0f, 1.5f, 7.0f, c));
            box.Add(SqPx(9.0f, 1.0f, 1.5f, 7.0f, c));
            box.Add(SqPx(10.5f, 2.25f, 1.5f, 4.5f, c));
            box.Add(SqPx(12.0f, 3.5f, 1.5f, 2.0f, c));
            return box;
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
