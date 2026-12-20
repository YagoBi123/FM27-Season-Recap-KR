using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-sbskin-v1 + infm-board2-v1 (LAB, default OFF / 'fm'): selectable broadcast scoreboard skins for the in-FM score bar.
    /// Default 'fm' keeps FM's own scoreboard and draws nothing. Supports 'band', 'slim', 'led', 'paper', plus
    /// 4 broadcast-era layouts ('stack', 'ribbon', 'split', 'wings'), 28 px club crests, 24 px competition logo/tier pill,
    /// Korean periods + stoppage time (90+3'), 2nd-leg aggregate ('합계 3-2'), red cards, and shoot-out ('PK 4-3' via InFmPk.cs).
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const float SbCrestPx = 28f, SbCompPx = 24f;
        private bool _sbskinOn, _sbskinTxtMaster, _sbWasPk, _sbHasAgg;
        private string _sbskinId = "fm", _sbskinBuilt;
        private VisualElement _sbHomeWing, _sbAwayWing, _sbScorePill, _sbLowerRow, _sbSubRow, _sbCompWrap, _sbCompLogoBox, _sbCompLogo, _sbCompPill, _sbCompSep;
        private VisualElement _sbHomeLogo, _sbHomeIniBox, _sbAwayLogo, _sbAwayIniBox, _sbAggPill, _sbPkPill;
        private Label _sbStopChip, _sbCompPillLbl, _sbHomeIni, _sbAwayIni, _sbAggLbl, _sbPkLbl, _sbPkDotsLbl;
        private string _sbStopCache, _sbCompTierCache, _sbHomeIniCache, _sbAwayIniCache, _sbAggCache, _sbPkCache, _sbPkDotsCache, _sbLogoMatchKey, _sbAggMatchKey;
        private readonly List<object> _sbPaintCbs = new();
        private readonly Texture2D[] _sbTex = new Texture2D[3];
        private readonly List<Texture2D> _sbOwnedTextures = new(3);
        private Task<(string Key, (int Slot, ArtworkImage Img, ArtworkPixels Pix, Exception Err)[] Items)> _sbDecodeTask;
        private byte _sbTriedMask;
        private int _sbAggBaseH, _sbAggBaseA, _sbPkSeenHN, _sbPkSeenAN, _sbPkHeldHN, _sbPkHeldAN, _sbPkHeldPh, _sbPkHeldPa;
        private readonly byte[] _sbPkBufH = new byte[PkMaxSlots], _sbPkBufA = new byte[PkMaxSlots], _sbPkHeldH = new byte[PkMaxSlots], _sbPkHeldA = new byte[PkMaxSlots];
        private readonly StringBuilder _sbPkSb = new(32);
        private DateTime _sbPkSeenAt = DateTime.MinValue, _sbskinTxtMtime = DateTime.MinValue;
        private DateTime _sbskinLogAt = DateTime.MinValue, _sbskinJsonCheckAt = DateTime.MinValue;
        private string _sbskinJsonBoard;
        private long _sbskinTicks, _sbskinTicksMax, _sbskinFrames, _sbskinBuilds;

        private static string NormalizeSbSkin(string raw)
        {
            switch ((raw ?? "").Trim().ToLowerInvariant())
            {
                case "fm": case "off": case "none": return "fm";
                case "combo": case "default": case "1": return "combo";
                case "band": return "band";
                case "slim": case "capsule": return "slim";
                case "led": case "dot": return "led";
                case "paper": case "news": return "paper";
                case "stack": case "2004": return "stack";
                case "ribbon": case "2008": case "2012": return "ribbon";
                case "split": case "2016": return "split";
                case "wings": case "2023": case "club": return "wings";
                default: return null;
            }
        }

        // fb-txt-v1 (PC 232 B1: an empty yagobi-infm.txt made the web offer the choice row but the DLL skip it): whitespace-only = no lab file, same rule as the web (FB.lab)
        private static bool NoLabTxt() { try { string p = Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-infm.txt"); return !File.Exists(p) || File.ReadAllText(p).Trim().Length == 0; } catch { return false; } }
        private string ReadJsonBoardSkin()
        {
            var now = DateTime.UtcNow;
            if ((now - _sbskinJsonCheckAt).TotalSeconds >= 2.5) {
                _sbskinJsonCheckAt = now;
                try {
                    string tp = Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-infm.txt");
                    if (!File.Exists(tp)) { _sbskinTxtMaster = false; _sbskinTxtMtime = DateTime.MinValue; }
                    else {
                        var mt = File.GetLastWriteTimeUtc(tp);
                        if (mt != _sbskinTxtMtime) { _sbskinTxtMtime = mt; var w = File.ReadAllText(tp).Trim().Split(SwitchSeparators, StringSplitOptions.RemoveEmptyEntries); _sbskinTxtMaster = w.Length > 0 && (w[0] == "1" || w[0].Equals("on", StringComparison.OrdinalIgnoreCase)); }
                    }
                } catch (Exception) { _sbskinTxtMaster = false; }
            }
            if (!_sbskinTxtMaster) return _sbskinJsonBoard = null;
            return _sbskinJsonBoard = (InFmCfg.HasJson && InFmCfg.MasterOn) ? (InFmCfg.PieceOn("bar") ? (NormalizeSbSkin(InFmCfg.BoardSkin) ?? "combo") : "fm") : "fm";
        }

        private string ActiveBarSkin => _sbskinOn && !string.IsNullOrEmpty(_sbskinId) ? _sbskinId : "fm";
        private bool BarShown => _barOn && !ShouldSkipBarForFmDefault;   // board2-s1 (Fable S-1): a 'bar' word without a skin draws nothing, so nothing sits below it
        private bool ShouldSkipBarForFmDefault => !_sbskinOn || string.Equals(ActiveBarSkin, "fm", StringComparison.OrdinalIgnoreCase);

        private void TickInFmBarSkin(DateTime now)
        {
            if (!_sbskinOn) return;
            long t0 = Stopwatch.GetTimestamp();
            try
            {
                _sbskinFrames++;
                if (_barObject != null && _sbskinBuilt != ActiveBarSkin) HideInFmBar("sbskin changed");
            }
            finally
            {
                try
                {
                    long sp = Stopwatch.GetTimestamp() - t0; _sbskinTicks += sp; if (sp > _sbskinTicksMax) _sbskinTicksMax = sp;
                    if (_sbskinLogAt == DateTime.MinValue) _sbskinLogAt = now;
                    else if ((now - _sbskinLogAt).TotalSeconds >= 60 && _sbskinFrames > 0)
                    {
                        double f = Stopwatch.Frequency;
                        Plugin.L.LogInfo($"In-FM sbskin (lab) last minute: skin '{_sbskinId}', frames {_sbskinFrames}, builds {_sbskinBuilds}, our work avg {_sbskinTicks * 1e6 / f / _sbskinFrames:0.0} µs/frame, worst {_sbskinTicksMax * 1000.0 / f:0.00} ms.");
                        _sbskinLogAt = now; _sbskinTicks = _sbskinTicksMax = _sbskinFrames = _sbskinBuilds = 0;
                    }
                }
                catch (Exception) { }
            }
        }

        private InFmLook ResolveBarSkinLook(string skin)
        {
            var baseLook = TopPartLook;
            bool customSet = !PieceStock("top") || (_partsOn && _activeTopPart != TopPartKind.None);
            // The skin chooses geometry. The active palette supplies surface and ink.
            if (customSet && baseLook.Modern) return baseLook;
            if (skin == "led")
            {
                return customSet && baseLook.Light ? baseLook
                    : new InFmLook(Pc(6, 7, 9, 0.97f), Pc(122, 82, 16), Pc(122, 82, 16, 0.55f), Pc(255, 224, 140), Pc(235, 178, 72), Pc(255, 180, 0), Pc(255, 180, 0), Pc(148, 114, 54), Pc(242, 85, 85), Pc(24, 17, 6, 0.95f), false);
            }
            if (skin == "paper")
            {
                var pBg = customSet && !baseLook.Light ? baseLook.Bg : Pc(242, 236, 224, 0.97f);
                bool lt = RelLum(pBg) > 0.34f;
                return new InFmLook(pBg, lt ? Pc(24, 20, 16) : baseLook.Border, lt ? Pc(24, 20, 16, 0.28f) : baseLook.Divider,
                    EnsureContrast(lt ? Pc(20, 17, 14) : baseLook.Text, pBg, 4.8f, lt),
                    EnsureContrast(lt ? Pc(82, 72, 60) : baseLook.Dim, pBg, 4.55f, lt),
                    EnsureContrast(lt ? Pc(172, 16, 38) : baseLook.Accent, pBg, 4.6f, lt),
                    lt ? Pc(172, 16, 38) : baseLook.ClubEdge, lt ? Pc(112, 102, 90) : baseLook.OpponentEdge,
                    EnsureContrast(Pc(180, 34, 28), pBg, 4.5f, lt), lt ? Pc(224, 215, 198, 0.96f) : baseLook.CloseBg, lt);
            }
            // Keep user-selected sets and the dedicated LED / paper palettes.
            // The remaining layouts share one pre-built value, including during score flashes.
            return customSet ? baseLook : Set51.Standard;
        }

        private static string Short3Club(string raw)
        {
            string s = ShortClub(raw).Replace(" ", "");
            if (s.Length == 0) return "?";
            bool ascii = true;
            for (int i = 0; i < s.Length; i++) if (s[i] > 127) { ascii = false; break; }
            if (ascii) return (s.Length <= 3 ? s : s.Substring(0, 3)).ToUpperInvariant();
            return s.Length <= 3 ? s : s.Substring(0, 3);
        }

        private VisualElement BuildCrestSlot(InFmLook look, float ml, float mr, float minFs, out VisualElement logoEl, out VisualElement iniBox, out Label iniLbl, float sz = SbCrestPx) {
            var w = new VisualElement { pickingMode = PickingMode.Ignore };
            w.style.width = w.style.height = new StyleLength(sz); w.style.flexShrink = new StyleFloat(0f); w.style.marginLeft = new StyleLength(ml); w.style.marginRight = new StyleLength(mr);
            w.style.alignItems = new StyleEnum<Align>(Align.Center); Try(() => w.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            logoEl = MakeBarLogoImage(sz);
            iniBox = new VisualElement { pickingMode = PickingMode.Ignore }; iniBox.style.width = iniBox.style.height = new StyleLength(sz); iniBox.style.backgroundColor = new StyleColor(look.CloseBg);
            iniBox.style.borderTopWidth = iniBox.style.borderBottomWidth = iniBox.style.borderLeftWidth = iniBox.style.borderRightWidth = new StyleFloat(1f);
            iniBox.style.borderTopColor = iniBox.style.borderBottomColor = iniBox.style.borderLeftColor = iniBox.style.borderRightColor = new StyleColor(look.Border);
            iniBox.style.alignItems = new StyleEnum<Align>(Align.Center); var ibx = iniBox; Try(() => ibx.style.justifyContent = new StyleEnum<Justify>(Justify.Center));   // merge fix: no out param inside a lambda
            Round(iniBox, 14f); iniBox.Add(iniLbl = GoalLabel("?", Mathf.Max(14f, minFs), look.Text, bold: true)); w.Add(logoEl); w.Add(iniBox); return w;
        }

        private static VisualElement MakeBarLogoImage(float size) {
            VisualElement el;
            try { var img = new Image(); Try(() => { var sc = typeof(Image).GetProperty("scaleMode"); if (sc?.CanWrite == true && sc.PropertyType.IsEnum) sc.SetValue(img, Enum.Parse(sc.PropertyType, "ScaleToFit")); }); el = img; }
            catch (Exception) { el = new VisualElement(); }
            el.pickingMode = PickingMode.Ignore; el.style.width = el.style.height = new StyleLength(size); el.style.flexShrink = new StyleFloat(0f); el.style.display = DisplayStyle.None; return el;
        }

        private static VisualElement MakeBarSubPill(InFmLook look, float ml) {
            var p = new VisualElement { pickingMode = PickingMode.Ignore }; p.style.display = DisplayStyle.None; p.style.flexDirection = FlexDirection.Row; p.style.alignItems = new StyleEnum<Align>(Align.Center);
            p.style.marginLeft = new StyleLength(ml); p.style.backgroundColor = new StyleColor(look.CloseBg); p.style.borderTopWidth = p.style.borderBottomWidth = p.style.borderRightWidth = new StyleFloat(1f);
            p.style.borderTopColor = p.style.borderBottomColor = p.style.borderRightColor = new StyleColor(look.Border); p.style.borderLeftWidth = new StyleFloat(3f); p.style.borderLeftColor = new StyleColor(look.Accent);
            Round(p, 3.5f); Pad(p, 8f, 1f); return p;
        }

        private void BuildSkinnedBarContent(VisualElement box, InFmLook look, Color edge)
        {
            long t0 = Stopwatch.GetTimestamp();
            _sbPaintCbs.Clear();
            string sk = ActiveBarSkin;
            _sbskinBuilt = sk; _sbStopChip = null; _sbStopCache = _sbCompTierCache = _sbHomeIniCache = _sbAwayIniCache = _sbAggCache = _sbPkCache = _sbPkDotsCache = null; _sbLowerRow = _sbSubRow = null; _sbWasPk = false;
            bool slim = sk == "slim", led = sk == "led", paper = sk == "paper", stack = sk == "stack";
            bool ribbon = sk == "ribbon", split = sk == "split", wings = sk == "wings";
            bool underClock = ribbon || split || wings;
            bool family = look.Id == "muk" && !led && !paper;
            float minFs = 12f / PpPanelScale(), h = slim ? 36f : stack ? 62f : 42f;
            Round(box, slim ? 18f : look.Broadcast7 ? 2f : family ? 8f : led || split || wings || sk == "band" ? 4f : paper ? 2f : 6f);
            Pad(box, slim ? 12f : wings || split ? 8f : 12f, !_moveBroken ? 4f : (stack ? 4f : 2f));
            box.style.backgroundColor = new StyleColor(look.Modern ? look.Bg : family ? Set51.Panel : ribbon ? Pc(12, 24, 52, 0.96f) : split || wings ? Pc(26, 10, 38, 0.96f) : look.Bg);
            box.style.borderLeftWidth = new StyleFloat(slim || split || wings ? 1f : paper ? 3f : 4f);
            box.style.borderRightWidth = new StyleFloat(sk == "band" ? 4f : 1f);
            box.style.borderLeftColor = new StyleColor(slim || split || wings ? look.Border : edge);
            box.style.borderRightColor = new StyleColor(sk == "band" ? look.OpponentEdge : look.Border);
            if (paper) { box.style.borderTopWidth = box.style.borderBottomWidth = new StyleFloat(2f); }

            _barTopBand = new VisualElement { pickingMode = PickingMode.Ignore };
            _barTopBand.style.position = Position.Absolute; _barTopBand.style.left = _barTopBand.style.right = _barTopBand.style.top = new StyleLength(0f);
            _barTopBand.style.height = new StyleLength(led || look.Broadcast7 ? 3f : 2f);
            _barTopBand.style.backgroundColor = new StyleColor(new Color(edge.r, edge.g, edge.b, look.Broadcast7 ? 1f : (sk == "band" || led) ? 0.40f : 0f));
            box.Add(_barTopBand);

            if (led) AddLedDotStrip(box, look.Accent);

            var outer = new VisualElement { pickingMode = PickingMode.Ignore };
            outer.style.flexDirection = FlexDirection.Column;
            outer.style.flexGrow = new StyleFloat(1f);
            outer.style.justifyContent = new StyleEnum<Justify>(Justify.Center);
            outer.style.alignItems = new StyleEnum<Align>(stack ? Align.FlexStart : Align.Center);
            if (!_moveBroken) box.Add(_mvBar.BuildHandleBar(this, _barHolder, box, look, "점수판", _barPlace == "tr", _barPlace == "tc" ? 710f : BarSideX, BarTopY, 500f,
                f => { outer.style.display = f ? DisplayStyle.None : DisplayStyle.Flex; }));

            var row = _barRow = new VisualElement { pickingMode = PickingMode.Ignore };
            row.style.flexDirection = FlexDirection.Row; row.style.alignItems = new StyleEnum<Align>(Align.Center); row.style.minHeight = new StyleLength(h);

            _sbCompWrap = new VisualElement { pickingMode = PickingMode.Ignore }; _sbCompWrap.style.flexDirection = FlexDirection.Row; _sbCompWrap.style.alignItems = new StyleEnum<Align>(Align.Center); _sbCompWrap.style.display = DisplayStyle.None;
            _sbCompLogoBox = new VisualElement { pickingMode = PickingMode.Ignore }; _sbCompLogoBox.style.width = _sbCompLogoBox.style.height = new StyleLength(SbCompPx); _sbCompLogoBox.style.backgroundColor = new StyleColor(Pc(244, 244, 244, 0.96f));
            _sbCompLogoBox.style.borderTopWidth = _sbCompLogoBox.style.borderBottomWidth = _sbCompLogoBox.style.borderLeftWidth = _sbCompLogoBox.style.borderRightWidth = new StyleFloat(1.5f);
            _sbCompLogoBox.style.borderTopColor = _sbCompLogoBox.style.borderBottomColor = _sbCompLogoBox.style.borderLeftColor = _sbCompLogoBox.style.borderRightColor = new StyleColor(look.Accent);
            _sbCompLogoBox.style.alignItems = new StyleEnum<Align>(Align.Center); Try(() => _sbCompLogoBox.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(_sbCompLogoBox, 4f); _sbCompLogoBox.style.display = DisplayStyle.None; _sbCompLogoBox.Add(_sbCompLogo = MakeBarLogoImage(20f));
            _sbCompPill = new VisualElement { pickingMode = PickingMode.Ignore }; _sbCompPill.style.minHeight = new StyleLength(SbCompPx); _sbCompPill.style.backgroundColor = new StyleColor(look.CloseBg);
            _sbCompPill.style.borderTopWidth = _sbCompPill.style.borderBottomWidth = _sbCompPill.style.borderLeftWidth = _sbCompPill.style.borderRightWidth = new StyleFloat(1.5f);
            _sbCompPill.style.borderTopColor = _sbCompPill.style.borderBottomColor = _sbCompPill.style.borderLeftColor = _sbCompPill.style.borderRightColor = new StyleColor(look.Accent);
            _sbCompPill.style.alignItems = new StyleEnum<Align>(Align.Center); Try(() => _sbCompPill.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            Round(_sbCompPill, 4f); Pad(_sbCompPill, 7f, 1f); _sbCompPill.Add(_sbCompPillLbl = GoalLabel("", Mathf.Max(14f, minFs), EnsureContrast(look.Accent, look.CloseBg, 4.5f, look.Light), bold: true));
            _sbCompWrap.Add(_sbCompLogoBox); _sbCompWrap.Add(_sbCompPill); _sbCompWrap.Add(_sbCompSep = BuildBarDivider(look.Divider)); row.Add(_sbCompWrap);

            Color redCol = look.Light ? EnsureContrast(Pc(196, 30, 36), look.Bg, 4.5f, true) : Pc(229, 38, 47);
            _barHomeMark = BuildRedCardMark(edge, 0f, 6f); _barHomeMark.style.display = (slim || wings) ? DisplayStyle.None : DisplayStyle.Flex; _barHomeMark.style.width = new StyleLength(4f); _barHomeMark.style.height = new StyleLength(20f);
            _barAwayMark = BuildRedCardMark(look.OpponentEdge, 6f, 0f); _barAwayMark.style.display = (slim || wings) ? DisplayStyle.None : DisplayStyle.Flex; _barAwayMark.style.width = new StyleLength(4f); _barAwayMark.style.height = new StyleLength(20f);
            float nameFs = Mathf.Max(slim ? 16.5f : 18f, minFs), numFs = Mathf.Max(slim ? 19.5f : look.Broadcast7 ? 24f : 22f, minFs + 2f);
            _barHome = GoalLabel("", nameFs, look.Text, bold: true); _barAway = GoalLabel("", nameFs, look.Text, bold: true);
            for (int i = 0; i < 3; i++) { _barHomeReds[i] = BuildRedCardMark(redCol, 4f, 0f); _barAwayReds[i] = BuildRedCardMark(redCol, 0f, 4f); }
            // crest-fill-v1 (jacob 12-14 17:32 KST '로고 더 키우자 · 정사각형이 네모 꽉차게'): crest = the row's full square (row height − 4), no inner padding
            float crestPx = Mathf.Max(SbCrestPx, (stack ? 42f : h) - 4f);
            var hCrest = BuildCrestSlot(look, 7f, 0f, minFs, out _sbHomeLogo, out _sbHomeIniBox, out _sbHomeIni, crestPx);
            var aCrest = BuildCrestSlot(look, 0f, 7f, minFs, out _sbAwayLogo, out _sbAwayIniBox, out _sbAwayIni, crestPx);

            _barHs = GoalLabel("-", numFs, look.Accent, bold: true);
            _barDash = GoalLabel(paper ? "—" : "–", Mathf.Max(slim ? 16f : 17.5f, minFs), look.Dim, bold: true);
            _barDash.style.marginLeft = _barDash.style.marginRight = new StyleLength(slim ? 5f : 7f);
            _barAs = GoalLabel("-", numFs, look.Accent, bold: true);

            _sbHomeWing = new VisualElement { pickingMode = PickingMode.Ignore }; _sbHomeWing.style.flexDirection = FlexDirection.Row; _sbHomeWing.style.alignItems = new StyleEnum<Align>(Align.Center);
            _sbAwayWing = new VisualElement { pickingMode = PickingMode.Ignore }; _sbAwayWing.style.flexDirection = FlexDirection.Row; _sbAwayWing.style.alignItems = new StyleEnum<Align>(Align.Center);
            _sbScorePill = new VisualElement { pickingMode = PickingMode.Ignore }; _sbScorePill.style.flexDirection = FlexDirection.Row; _sbScorePill.style.alignItems = new StyleEnum<Align>(Align.Center);

            if (stack)
            {
                var stackCol = new VisualElement { pickingMode = PickingMode.Ignore }; stackCol.style.flexDirection = FlexDirection.Column;
                var hSp = new VisualElement { pickingMode = PickingMode.Ignore }; hSp.style.flexGrow = new StyleFloat(1f);
                var aSp = new VisualElement { pickingMode = PickingMode.Ignore }; aSp.style.flexGrow = new StyleFloat(1f);
                hCrest.style.marginLeft = new StyleLength(0f); hCrest.style.marginRight = new StyleLength(7f);
                _sbHomeWing.Add(_barHomeMark); _sbHomeWing.Add(hCrest); _sbHomeWing.Add(_barHome); for (int i = 0; i < 3; i++) _sbHomeWing.Add(_barHomeReds[i]);
                _sbHomeWing.Add(hSp); _barHs.style.marginLeft = new StyleLength(14f); _sbHomeWing.Add(_barHs);
                _sbAwayWing.style.marginTop = new StyleLength(4f); _barAwayMark.style.marginLeft = new StyleLength(0f); _barAwayMark.style.marginRight = new StyleLength(6f);
                _sbAwayWing.Add(_barAwayMark); _sbAwayWing.Add(aCrest); _sbAwayWing.Add(_barAway); for (int i = 0; i < 3; i++) { _barAwayReds[i].style.marginLeft = new StyleLength(4f); _barAwayReds[i].style.marginRight = new StyleLength(0f); _sbAwayWing.Add(_barAwayReds[i]); }
                _sbAwayWing.Add(aSp); _barAs.style.marginLeft = new StyleLength(14f); _sbAwayWing.Add(_barAs);
                stackCol.Add(_sbHomeWing); stackCol.Add(_sbAwayWing); row.Add(stackCol);
            }
            else
            {
                if (ribbon || split || wings) { Pad(_sbHomeWing, 9f, 3f); Pad(_sbAwayWing, 9f, 3f); Round(_sbHomeWing, 3f); Round(_sbAwayWing, 3f); }
                _sbHomeWing.Add(_barHomeMark); _sbHomeWing.Add(_barHome);
                for (int i = 0; i < 3; i++) _sbHomeWing.Add(_barHomeReds[i]);
                _sbHomeWing.Add(hCrest);

                _sbScorePill.style.marginLeft = _sbScorePill.style.marginRight = new StyleLength(slim ? 8f : 10f);
                Color spBg = slim ? Color.clear : ribbon ? Pc(10, 20, 46) : split ? Pc(8, 228, 132) : wings ? Pc(24, 9, 36) : led ? Pc(18, 13, 4) : sk == "band" && !look.Light ? Pc(18, 18, 18, 0.98f) : look.CloseBg;
                if (family && !slim) spBg = split ? Set51.Mint : Set51.Ink;
                if (look.Modern && !slim) spBg = split ? look.Accent : look.Cell;
                _sbScorePill.style.backgroundColor = new StyleColor(spBg);
                if (!slim)
                {
                    _sbScorePill.style.borderTopWidth = new StyleFloat(sk == "band" ? 2.5f : 1f);
                    _sbScorePill.style.borderBottomWidth = _sbScorePill.style.borderLeftWidth = _sbScorePill.style.borderRightWidth = new StyleFloat(1f);
                    _sbScorePill.style.borderTopColor = new StyleColor(sk == "band" ? look.Accent : look.Border);
                    _sbScorePill.style.borderBottomColor = _sbScorePill.style.borderLeftColor = _sbScorePill.style.borderRightColor = new StyleColor(look.Border);
                    Round(_sbScorePill, paper || led ? 2f : 4f); Pad(_sbScorePill, 12f, 2f);
                }
                _sbScorePill.Add(_barHs); _sbScorePill.Add(_barDash); _sbScorePill.Add(_barAs);

                _sbAwayWing.Add(aCrest);
                for (int i = 0; i < 3; i++) _sbAwayWing.Add(_barAwayReds[i]);
                _sbAwayWing.Add(_barAway); _sbAwayWing.Add(_barAwayMark);
                row.Add(_sbHomeWing); row.Add(_sbScorePill); row.Add(_sbAwayWing);
            }

            _barClockPill = new VisualElement { pickingMode = PickingMode.Ignore }; _barClockPill.style.flexDirection = FlexDirection.Row; _barClockPill.style.alignItems = new StyleEnum<Align>(Align.Center);
            Color clkBg = slim ? Color.clear : split ? Pc(246, 248, 252, 0.98f) : underClock ? Pc(18, 12, 30, 0.96f) : paper && look.Light ? Pc(226, 217, 200) : sk == "stack" ? new Color(edge.r, edge.g, edge.b, 0.16f) : look.CloseBg;
            if (family && !stack && !slim) clkBg = split ? Set51.Text : Set51.Cell;
            if (look.Modern && !slim) clkBg = look.Cell;
            _barClockPill.style.backgroundColor = new StyleColor(clkBg); Round(_barClockPill, 4f); Pad(_barClockPill, slim ? 4f : 8f, 2f);
            Color minCol = split ? Pc(16, 20, 32) : underClock ? Color.white : look.Accent;
            Color perCol = split ? Pc(66, 76, 94) : underClock ? Pc(214, 220, 232) : look.Dim;
            if (family && !split) { minCol = Set51.Mint; perCol = Set51.Muted; }
            if (look.Modern) { minCol = look.Accent; perCol = look.Dim; }
            _barMin = GoalLabel("", Mathf.Max(slim ? 16.5f : 18f, minFs), minCol, bold: true); _barMin.style.marginRight = new StyleLength(5f);
            _sbStopChip = GoalLabel("", Mathf.Max(15f, minFs), look.Modern ? look.Assist : split ? Pc(180, 20, 42) : family ? Set51.Gold : Pc(255, 204, 78), bold: true); _sbStopChip.style.marginRight = new StyleLength(5f); _sbStopChip.style.display = DisplayStyle.None;
            _barPeriod = GoalLabel("", Mathf.Max(14.5f, minFs), perCol, bold: true);
            _barClockPill.Add(_barMin); _barClockPill.Add(_sbStopChip); _barClockPill.Add(_barPeriod);

            if (!underClock) { row.Add(BuildBarDivider(look.Divider)); row.Add(_barClockPill); }
            outer.Add(row);
            _sbSubRow = new VisualElement { pickingMode = PickingMode.Ignore }; _sbSubRow.style.flexDirection = FlexDirection.Row; _sbSubRow.style.alignItems = new StyleEnum<Align>(Align.Center);
            _sbSubRow.style.marginTop = new StyleLength(3f); _sbSubRow.style.display = underClock ? DisplayStyle.Flex : DisplayStyle.None;
            if (underClock) { _sbLowerRow = _sbSubRow; _sbSubRow.Add(_barClockPill); }
            _sbAggPill = MakeBarSubPill(look, underClock ? 6f : 0f); _sbAggPill.Add(_sbAggLbl = GoalLabel("", Mathf.Max(14.5f, minFs), look.Text, bold: true));
            _sbPkPill = MakeBarSubPill(look, 6f); _sbPkPill.Add(_sbPkLbl = GoalLabel("", Mathf.Max(15f, minFs), look.Accent, bold: true));
            _sbPkDotsLbl = GoalLabel("", Mathf.Max(14f, minFs), look.Text, bold: true); _sbPkDotsLbl.style.marginLeft = new StyleLength(7f); _sbPkDotsLbl.style.display = DisplayStyle.None;
            _sbPkPill.Add(_sbPkDotsLbl); _sbSubRow.Add(_sbAggPill); _sbSubRow.Add(_sbPkPill); outer.Add(_sbSubRow);
            box.Add(outer); ApplyBarLogoTextures();
            _sbskinBuilds++; _sbskinTicks += Stopwatch.GetTimestamp() - t0;
        }

        private void AddLedDotStrip(VisualElement box, Color amber)
        {
            var strip = new VisualElement { pickingMode = PickingMode.Ignore };
            strip.style.position = Position.Absolute; strip.style.left = strip.style.right = new StyleLength(6f); strip.style.bottom = new StyleLength(2f); strip.style.height = new StyleLength(3f);
            Try(() =>
            {
                var cb = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(InFmCost.Bind<MeshGenerationContext>(ctx =>
                {
                    var p = ctx.painter2D; if (p == null) return;
                    p.fillColor = new Color(amber.r, amber.g, amber.b, 0.25f);
                    float w = strip.layout.width > 10f ? strip.layout.width : 320f;
                    for (float x = 2f; x < w - 4f; x += 8f) { p.BeginPath(); p.Arc(new Vector2(x, 1.5f), 1.0f, 0f, 360f); p.Fill(); }
                }));
                strip.generateVisualContent = cb; _sbPaintCbs.Add(cb);
            });
            box.Add(strip);
        }

        private void ApplyBarSkinColorsAndNames(DateTime now, string home, string away, bool mineHome, Color edge, InFmLook look)
        {
            string sk = ActiveBarSkin;
            bool slim = sk == "slim", wings = sk == "wings", ribbon = sk == "ribbon", split = sk == "split";
            string hShort = ShortClub(home), aShort = ShortClub(away);
            string hName = slim ? Short3Club(home) : (wings && _barHomeFlashUntil > now ? "GOAL!" : hShort);
            string aName = slim ? Short3Club(away) : (wings && _barAwayFlashUntil > now ? "GOAL!" : aShort);
            SetBarText(_barHome, ref _barHomeText, hName);
            SetBarText(_barAway, ref _barAwayText, aName);
            SetBarText(_sbHomeIni, ref _sbHomeIniCache, hShort.Length > 0 ? hShort.Substring(0, 1).ToUpperInvariant() : "?");
            SetBarText(_sbAwayIni, ref _sbAwayIniCache, aShort.Length > 0 ? aShort.Substring(0, 1).ToUpperInvariant() : "?");

            Color hCol = mineHome ? edge : Pc(44, 78, 138);
            Color aCol = !mineHome ? edge : Pc(138, 42, 58);
            if (_sbHomeIniBox != null && _sbAwayIniBox != null) { _sbHomeIniBox.style.backgroundColor = new StyleColor(hCol); _sbAwayIniBox.style.backgroundColor = new StyleColor(aCol); _sbHomeIni.style.color = new StyleColor(P4Contrast(hCol)); _sbAwayIni.style.color = new StyleColor(P4Contrast(aCol)); }
            if (sk == "band")
            {
                _barBox.style.borderLeftColor = new StyleColor(cCol(mineHome, edge, look.OpponentEdge));
                _barBox.style.borderRightColor = new StyleColor(cCol(!mineHome, edge, look.OpponentEdge));
            }
            if (wings && _sbHomeWing != null && _sbAwayWing != null)
            {
                _sbHomeWing.style.backgroundColor = new StyleColor(hCol);
                _sbAwayWing.style.backgroundColor = new StyleColor(aCol);
                _barHome.style.color = new StyleColor(P4Contrast(hCol));
                _barAway.style.color = new StyleColor(P4Contrast(aCol));
                _barHs.style.color = _barDash.style.color = _barAs.style.color = new StyleColor(Color.white);
            }
            else if (ribbon && _sbHomeWing != null && _sbAwayWing != null)
            {
                var plate = look.Id == "muk" ? Set51.Text : Pc(243, 246, 250, 0.98f); var ink = look.Id == "muk" ? Set51.Ink : Pc(15, 23, 42);
                _sbHomeWing.style.backgroundColor = _sbAwayWing.style.backgroundColor = new StyleColor(plate);
                _barHome.style.color = _barAway.style.color = new StyleColor(ink);
                _barHs.style.color = _barDash.style.color = _barAs.style.color = new StyleColor(Color.white);
            }
            else if (split && _sbHomeWing != null && _sbAwayWing != null)
            {
                _sbHomeWing.style.backgroundColor = _sbAwayWing.style.backgroundColor = new StyleColor(look.Id == "muk" ? Set51.Head : Pc(34, 11, 46));
                _barHome.style.color = _barAway.style.color = new StyleColor(Color.white);
                _barHs.style.color = _barDash.style.color = _barAs.style.color = new StyleColor(Pc(16, 8, 24));
            }
            if (look.Modern && (split || ribbon || wings))
            {
                if (!wings && _sbHomeWing != null && _sbAwayWing != null)
                {
                    _sbHomeWing.style.backgroundColor = _sbAwayWing.style.backgroundColor = new StyleColor(look.Head);
                    _barHome.style.color = _barAway.style.color = new StyleColor(look.HeadText);
                }
                _barHs.style.color = _barDash.style.color = _barAs.style.color = new StyleColor(split ? look.OnAccent : look.Accent);
            }
            static Color cCol(bool ours, Color e, Color o) => ours ? e : o;
        }

        private void ResetBarExtrasForMatch() { _sbPkSeenHN = _sbPkSeenAN = _sbPkHeldHN = _sbPkHeldAN = _sbPkHeldPh = _sbPkHeldPa = 0; _sbPkSeenAt = DateTime.MinValue; _sbAggMatchKey = null; _sbHasAgg = false; }
        private void ResetSkinnedBarRefs(bool dropLogos) {
            _sbPaintCbs.Clear(); _sbHomeWing = _sbAwayWing = _sbScorePill = _sbLowerRow = _sbSubRow = _sbCompWrap = _sbCompLogoBox = _sbCompLogo = _sbCompPill = _sbCompSep = null;
            _sbHomeLogo = _sbHomeIniBox = _sbAwayLogo = _sbAwayIniBox = _sbAggPill = _sbPkPill = null;
            _sbStopChip = _sbCompPillLbl = _sbHomeIni = _sbAwayIni = _sbAggLbl = _sbPkLbl = _sbPkDotsLbl = null;
            _sbStopCache = _sbCompTierCache = _sbHomeIniCache = _sbAwayIniCache = _sbAggCache = _sbPkCache = _sbPkDotsCache = null;
            if (dropLogos) ClearBarLogos();
        }
        private void ClearBarLogos() {
            _sbLogoMatchKey = _sbAggMatchKey = null; _sbTriedMask = 0; _sbHasAgg = false; _sbTex[0] = _sbTex[1] = _sbTex[2] = null;
            for (int i = 0; i < _sbOwnedTextures.Count; i++) { try { if (_sbOwnedTextures[i] != null) UnityEngine.Object.Destroy(_sbOwnedTextures[i]); } catch (Exception) { } }
            _sbOwnedTextures.Clear();
        }

        private void UpdateBarExtras(DateTime now, LiveMatch.Detail det, string home, string away, bool mineHome, int hs, int @as, bool isPk, int rawPh, int rawPa, int pkHN, int pkAN, bool pkCertain, Color edge, InFmLook look) {
            string mk = (home ?? "") + "|" + (away ?? "") + "|" + (det?.date ?? "");
            if (_sbLogoMatchKey != null && _sbLogoMatchKey != mk) ClearBarLogos();
            _sbLogoMatchKey = mk; PumpBarLogoDecode(mk, det, home, away, mineHome);
            SetBarText(_sbCompPillLbl, ref _sbCompTierCache, CompTierBadgeText(det?.comp, LiveHub.LastSeasonData?.Division));
            ApplyBarLogoTextures(); EnsureBarFirstLeg(mk, det);
            string aggTxt = _sbHasAgg && hs >= 0 && @as >= 0 ? "합계 " + ScoreText(_sbAggBaseH + hs) + "-" + ScoreText(_sbAggBaseA + @as) : "";
            SetBarText(_sbAggLbl, ref _sbAggCache, aggTxt); if (_sbAggPill != null) _sbAggPill.style.display = aggTxt.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;

            string pkTxt = "", dotsTxt = "";
            if (isPk) {
                if (pkHN != _sbPkSeenHN || pkAN != _sbPkSeenAN) { _sbPkSeenHN = pkHN; _sbPkSeenAN = pkAN; _sbPkSeenAt = now; }
                bool hold = _ifDelay > 0 && _ifDelay <= 30 && (pkHN > _sbPkHeldHN || pkAN > _sbPkHeldAN || rawPh > _sbPkHeldPh || rawPa > _sbPkHeldPa) && (now - _sbPkSeenAt).TotalSeconds < _ifDelay;
                if (!hold) { _sbPkHeldHN = pkHN; _sbPkHeldAN = pkAN; _sbPkHeldPh = rawPh; _sbPkHeldPa = rawPa; Array.Copy(_sbPkBufH, _sbPkHeldH, PkMaxSlots); Array.Copy(_sbPkBufA, _sbPkHeldA, PkMaxSlots); }
                pkTxt = "PK " + ScoreText(_sbPkHeldPh) + "-" + ScoreText(_sbPkHeldPa);
                if (pkCertain && (_sbPkHeldHN + _sbPkHeldAN) > 0) {
                    int slots = Math.Min(PkMaxSlots, Math.Max(5, Math.Max(_sbPkHeldHN, _sbPkHeldAN))); _sbPkSb.Clear();
                    for (int i = 0; i < slots; i++) _sbPkSb.Append(i < _sbPkHeldHN ? (_sbPkHeldH[i] == 2 ? '●' : '×') : '○');
                    _sbPkSb.Append(" · ");
                    for (int i = 0; i < slots; i++) _sbPkSb.Append(i < _sbPkHeldAN ? (_sbPkHeldA[i] == 2 ? '●' : '×') : '○');
                    dotsTxt = _sbPkSb.ToString();
                }
            }
            SetBarText(_sbPkLbl, ref _sbPkCache, pkTxt); SetBarText(_sbPkDotsLbl, ref _sbPkDotsCache, dotsTxt);
            if (_sbPkDotsLbl != null) _sbPkDotsLbl.style.display = dotsTxt.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
            if (_sbPkPill != null) _sbPkPill.style.display = pkTxt.Length > 0 ? DisplayStyle.Flex : DisplayStyle.None;
            if (_sbSubRow != null && _sbLowerRow == null) _sbSubRow.style.display = (aggTxt.Length > 0 || pkTxt.Length > 0) ? DisplayStyle.Flex : DisplayStyle.None;
        }

        private void PumpBarLogoDecode(string mk, LiveMatch.Detail det, string home, string away, bool mineHome) {
            if (_sbDecodeTask != null) {
                if (!_sbDecodeTask.IsCompleted) return;
                var done = _sbDecodeTask; _sbDecodeTask = null;
                if (!done.IsFaulted && !done.IsCanceled && done.Result.Key == mk && done.Result.Items != null)
                    foreach (var it in done.Result.Items) { var tex = UploadPicture(it.Img, it.Pix, it.Err); if (tex != null) { _sbOwnedTextures.Add(tex); _sbTex[it.Slot] = tex; } }
            }
            if (_sbTriedMask == 7) return;
            var sd = LiveHub.LastSeasonData; var art = sd?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork; if (art == null) return;
            ArtworkImage PickClub(long? rawId, string club, bool ours) { uint? id = rawId is long v && v > 0 && v <= uint.MaxValue ? (uint)v : (sd != null && club != null && sd.TeamIds.TryGetValue(club, out var tid) ? tid : null); return art.ClubLogo(id) ?? (ours ? art.Crest : null); }
            string comp = det?.comp?.Trim();
            ArtworkImage cImg = !string.IsNullOrEmpty(comp) ? (art.CompLogo(comp) ?? (!string.IsNullOrEmpty(sd?.Division) && SameBarText(comp, sd.Division) ? art.CompLogo(sd.Division) : null)) : null;
            ArtworkImage[] cand = { det != null ? PickClub(det.homeLogo, home, mineHome) : null, det != null ? PickClub(det.awayLogo, away, !mineHome) : null, cImg };
            bool[] ready = { det != null, det != null, !string.IsNullOrEmpty(comp) };
            List<(int Slot, ArtworkImage Img)> todo = null;
            for (int s = 0; s < 3; s++) {
                byte bit = (byte)(1 << s); if ((_sbTriedMask & bit) != 0 || !ready[s]) continue;
                _sbTriedMask |= bit; if (_sbTex[s] != null) continue;   // board2-s3 (Fable S-3): an in-flight decode already filled it
                var img = cand[s]; if (img == null) continue;
                // board2-s2 (Fable S-2): always our own copy (a borrowed recap-panel texture can be destroyed under us)
                (todo ??= new List<(int, ArtworkImage)>(3)).Add((s, img));
            }
            if (todo == null) return;
            var jobs = todo.ToArray();
            _sbDecodeTask = Task.Run(() => {
                var res = new (int, ArtworkImage, ArtworkPixels, Exception)[jobs.Length];
                for (int i = 0; i < jobs.Length; i++) {
                    var (slot, img) = jobs[i];
                    try { using (DiskWrites.Forbid(PanelRead.Reason)) { if (img.Bytes == null) throw new InvalidDataException("no logo"); Plugin.LoadArtworkDecoder(); res[i] = (slot, img, ArtworkPixels.Decode(img, 64), null); } }
                    catch (Exception e) { res[i] = (slot, img, null, e.GetBaseException()); }
                }
                return (mk, res);
            });
        }

        private void ApplyBarLogoTextures() {
            if (_sbHomeLogo != null && _sbHomeIniBox != null) { if (_sbTex[0] != null) SetPicture(_sbHomeLogo, _sbTex[0]); _sbHomeLogo.style.display = _sbTex[0] != null ? DisplayStyle.Flex : DisplayStyle.None; _sbHomeIniBox.style.display = _sbTex[0] == null ? DisplayStyle.Flex : DisplayStyle.None; }
            if (_sbAwayLogo != null && _sbAwayIniBox != null) { if (_sbTex[1] != null) SetPicture(_sbAwayLogo, _sbTex[1]); _sbAwayLogo.style.display = _sbTex[1] != null ? DisplayStyle.Flex : DisplayStyle.None; _sbAwayIniBox.style.display = _sbTex[1] == null ? DisplayStyle.Flex : DisplayStyle.None; }
            if (_sbCompWrap != null && _sbCompLogoBox != null && _sbCompLogo != null && _sbCompPill != null) {
                bool hasLogo = _sbTex[2] != null, hasTier = !string.IsNullOrEmpty(_sbCompTierCache);
                if (hasLogo) SetPicture(_sbCompLogo, _sbTex[2]);
                _sbCompLogo.style.display = _sbCompLogoBox.style.display = hasLogo ? DisplayStyle.Flex : DisplayStyle.None;
                _sbCompPill.style.display = (!hasLogo && hasTier) ? DisplayStyle.Flex : DisplayStyle.None;
                _sbCompWrap.style.display = (hasLogo || hasTier) ? DisplayStyle.Flex : DisplayStyle.None;
            }
        }

        private void EnsureBarFirstLeg(string mk, LiveMatch.Detail m) {
            if (_sbAggMatchKey == mk) return;
            var sd = LiveHub.LastSeasonData; if (m == null || sd == null) return;
            _sbAggMatchKey = mk; _sbHasAgg = false; _sbAggBaseH = _sbAggBaseA = 0;
            string opp = (m.mineHome ? m.away : m.home)?.Trim(); if (string.IsNullOrEmpty(opp)) return;
            string day = (m.date ?? "").Length >= 10 ? m.date.Substring(0, 10) : (sd.Date?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) ?? "");
            string comp = m.comp?.Trim() ?? "", st = m.stage ?? "";
            bool leg2 = st.IndexOf("2차전", StringComparison.Ordinal) >= 0 || st.IndexOf("2nd leg", StringComparison.OrdinalIgnoreCase) >= 0 || st.IndexOf("second leg", StringComparison.OrdinalIgnoreCase) >= 0;
            if (!leg2 && sd.Upcoming != null)
                for (int i = 0; i < sd.Upcoming.Count; i++) {
                    var u = sd.Upcoming[i]; if (u == null || !u.SecondLeg || !SameBarText(u.Opponent, opp)) continue;
                    string ud = u.Date?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) ?? "";
                    if (day.Length == 10 && ud.Length == 10 && ud != day) continue;
                    if (comp.Length > 0 && !string.IsNullOrEmpty(u.Competition) && !SameBarText(u.Competition, comp)) continue;
                    leg2 = true; if (comp.Length == 0) comp = u.Competition?.Trim() ?? ""; break;
                }
            if (!leg2 || comp.Length == 0 || sd.Matches == null) return;
            for (int i = sd.Matches.Count - 1; i >= 0; i--) {
                var r = sd.Matches[i]; if (r == null || r.Friendly || r.SecondLeg || !SameBarText(r.Opponent, opp) || !SameBarText(r.Competition, comp)) continue;
                string rd = r.Date?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) ?? "";
                if (day.Length == 10 && rd.Length == 10 && string.CompareOrdinal(rd, day) >= 0) continue;
                _sbHasAgg = true; _sbAggBaseH = m.mineHome ? r.GoalsFor : r.GoalsAgainst; _sbAggBaseA = m.mineHome ? r.GoalsAgainst : r.GoalsFor; return;
            }
        }

        private static bool SameBarText(string a, string b) => !string.IsNullOrWhiteSpace(a) && !string.IsNullOrWhiteSpace(b) && string.Equals(a.Trim(), b.Trim(), StringComparison.OrdinalIgnoreCase);
        private static string CompTierBadgeText(string comp, string division) {
            if (string.IsNullOrWhiteSpace(comp)) return "";
            string t = " " + comp.Trim().ToLowerInvariant() + " ";
            bool Has(params string[] ws) { for (int i = 0; i < ws.Length; i++) if (t.IndexOf(ws[i], StringComparison.Ordinal) >= 0) return true; return false; }
            if (Has("컵", "cup", "trophy", "트로피", "챔피언스", "champions", "유로파", "europa", "컨퍼런스", "conference", "shield", "실드", "pokal", "포칼", "copa", "coppa", "코파", "coupe", "taça", "libertadores", "리베르타도레스", "acl", "play-off", "플레이오프")) return "컵";
            if (Has("league two", "league 2", "리그 투", "리그투", "리그2", "4부", "k4", "regionalliga", "serie d")) return "4부";
            if (Has("league one", "league 1", "리그 원", "리그원", "리그1", "3. liga", "3.리가", "3. 리가", "serie c", "세리에 c", "3부", "k3")) return "3부";
            if (Has("championship", "챔피언십", "k리그2", "k 리그2", "k리그 2", "k league 2", "2. bundesliga", "2. 분데스리가", "serie b", "세리에 b", "ligue 2", "리그 되", "리그되", "laliga2", "la liga 2", "segunda", "세군다", "eerste divisie", "2부", "1. lig")) return "2부";
            if (Has("premier league", "프리미어", "k리그1", "k 리그1", "k리그 1", "k league 1", "laliga", "la liga", "라리가", "bundesliga", "분데스리가", "serie a", "세리에 a", "ligue 1", "리그 앙", "리그앙", "eredivisie", "에레디비시", "primeira", "premiership", "1부")) return "1부";
            return ((!string.IsNullOrWhiteSpace(division) && SameBarText(comp, division)) || Has("리그", "league", "liga", "ligue", "serie", "세리에", "division", "디비전", "내셔널")) ? "리그" : "컵";
        }

        private static string FormatFixedKoreanPeriod(string period, string min)
        {
            // Bug fix: when FM leaves period empty, never mislabel 90+ stoppage time (> 90) as '연장'.
            string p = (period ?? "").Trim();
            if (p.Length == 0) {
                string m = (min ?? "").Trim(); if (m.Length == 0) return "";
                if (m.StartsWith("120+", StringComparison.Ordinal)) return "연장 후반";
                if (m.StartsWith("105+", StringComparison.Ordinal)) return "연장 전반";
                if (m.StartsWith("45+", StringComparison.Ordinal)) return "전반";
                int n = FirstMinuteNumber(m); return n > 45 ? "후반" : n >= 0 ? "전반" : "";
            }
            if (p.IndexOf("pen", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("shoot", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("승부", StringComparison.Ordinal) >= 0) return "승부차기";
            if (p.IndexOf("extra", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("연장", StringComparison.Ordinal) >= 0 || p.Equals("ET1", StringComparison.OrdinalIgnoreCase) || p.Equals("ET2", StringComparison.OrdinalIgnoreCase))
            {
                if (p.IndexOf("second", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("2nd", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("후반", StringComparison.Ordinal) >= 0 || p.EndsWith("2", StringComparison.Ordinal)) return "연장 후반";
                if (p.IndexOf("first", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("1st", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("전반", StringComparison.Ordinal) >= 0 || p.EndsWith("1", StringComparison.Ordinal)) return "연장 전반";
                int em = FirstMinuteNumber(min); return em >= 106 ? "연장 후반" : em >= 90 ? "연장 전반" : "연장";
            }
            if (p.IndexOf("second", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("2nd", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("후반", StringComparison.Ordinal) >= 0) return "후반";
            if (p.IndexOf("first", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("1st", StringComparison.OrdinalIgnoreCase) >= 0 || p.IndexOf("전반", StringComparison.Ordinal) >= 0) return "전반";
            return "";
        }

        private static string FormatBoardClock(string raw, string korPeriod) {
            if (string.IsNullOrWhiteSpace(raw)) return "";
            string m = FormatAsciiMinute(raw); if (m.IndexOf('+') > 0) return m;
            string core = m.EndsWith("'", StringComparison.Ordinal) ? m.Substring(0, m.Length - 1) : m;
            int colon = core.IndexOf(':'), regBase = korPeriod == "전반" ? 45 : korPeriod == "후반" ? 90 : korPeriod == "연장 전반" ? 105 : korPeriod == "연장 후반" ? 120 : 0;
            if (colon > 0) return int.TryParse(core.Substring(0, colon), NumberStyles.Integer, CultureInfo.InvariantCulture, out int mm) && regBase > 0 && mm >= regBase ? ScoreText(regBase) + "+" + ScoreText(mm - regBase + 1) + "'" : core;
            return regBase > 0 && int.TryParse(core, NumberStyles.Integer, CultureInfo.InvariantCulture, out int mn) && mn > regBase ? ScoreText(regBase) + "+" + ScoreText(mn - regBase) + "'" : m;
        }
    }
}
