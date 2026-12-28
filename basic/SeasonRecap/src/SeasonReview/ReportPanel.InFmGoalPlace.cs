using System;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // goal-place-v1 (jacob 12-23 "가운데 goal이거도 위치조정이나 사이즈 조절가능하게만들어"): a goal is on screen for a few seconds only, too short to
    // move it. The settings ask for a sample GOAL that stays until it stands right. It is the scene that is worn, with its two names, in the
    // very place and size a goal will have. Works outside a match too; a real goal takes the screen at once. Nothing here reaches FM.
    internal sealed partial class ReportPanel
    {
        private const double GoalTestLife = 180;
        private bool _gtOn, _gtUp, _gtBack;   // asked for · drawn now · open the settings again afterwards
        private DateTime _gtUntil, _gtSince, _gtNext;
        private string _gtLook;
        private float _gtU = 1f, _gtTop;
        private VisualElement _gtFrame, _gtBar;
        private Label _gtSize;
        private readonly System.Collections.Generic.List<object> _gtEvents = new();

        /// <summary>The settings asked (or asked to stop). Only while the goal scene is switched on.</summary>
        private void AskGoalTest(bool on)
        {
            if (!on) { EndGoalTest("done"); return; }
            if (!_igOn || _igBroken) return;
            var now = DateTime.UtcNow;
            if (!_gtOn) { _gtSince = now; _gtNext = default; }
            _gtOn = true; _gtUntil = now.AddSeconds(GoalTestLife);
            InFmCfg.GoalTestUp = true;
        }

        private void EndGoalTest(string why)
        {
            if (!_gtOn) return;
            _gtOn = false; InFmCfg.GoalTestUp = false;
            if (why == "a goal") ArrangeSeesGoal();
            if (_gtUp) DismissInFmGoal("sample " + why);
            try { Plugin.L.LogInfo("[goal-place] closed: " + why); } catch (Exception) { }
            if (_gtBack) { _gtBack = false; if (why == "done") AskOvSettingsBack(); }
        }

        partial void AskOvSettingsBack();   // the settings window inside FM, where the edition has one

        // Every dismissal passes here: the sample's values must never be taken for a goal's.
        private void DropGoalSample(string why)
        {
            if (!_gtUp) return;
            _gtUp = false;
            _igHasIncident = false; _igRawName = _igRawAssist = _igRawMin = null;
            if (_igBand?.Lab != null) _igBand.Lab.Serial = -1;
            SetGoalPair(null);
            SetScorerDisplay(_gtBar, false); SetScorerDisplay(_gtFrame, false);
            if (why == "closed by the user") EndGoalTest("done");
        }

        private void ForgetGoalSample() { DropGoalSample("gone"); _gtBar = _gtFrame = null; _gtSize = null; _gtEvents.Clear(); }

        /// <summary>True while the sample has the piece to itself this frame.</summary>
        private bool TickGoalPlacing(DateTime now)
        {
            if (!_gtOn) return false;
            try { return RunGoalPlacing(now); }
            catch (Exception e)
            {   // a sample that fails must not count against the real scene
                EndGoalTest("error: " + e.GetBaseException().Message);
                HideInFmGoal("sample failed");
                return false;
            }
        }

        private bool RunGoalPlacing(DateTime now)
        {
            if (_open) { EndGoalTest("recap opened"); return false; }
            if (_mvGoal.Placing) _gtUntil = now.AddSeconds(GoalTestLife);
            if (now >= _gtUntil) { EndGoalTest("time up"); return false; }
            if (!_gtUp && _igMode != IgMode.None) return false;   // a real one is playing: wait for its end
            if (LiveMatch.CardNow is { } card)
            {
                if (now >= _igNextLook)
                {
                    _igNextLook = now.AddMilliseconds(250);
                    var c = HoldForSpoiler(now, card);
                    int hs = Whole(c.Hs), @as = Whole(c.As);
                    bool known = c.Home == _igHomeRaw && c.Away == _igAwayRaw && _igHs >= 0 && _igAs >= 0;
                    if (known && hs >= 0 && @as >= 0 && (hs != _igHs || @as != _igAs))
                    {
                        EndGoalTest("a goal"); _igNextLook = default;
                        return false;
                    }
                    if (!known && _igObject != null && _igSteps == null) InspectInFmGoalData(now, c);   // the ordinary first look at a match
                }
            }
            if (_igObject != null && (Mathf.Abs(_igBuiltK - InFmTextK()) > 0.001f || _igBuilt720 != (PpPanelScale() < 0.74f))) HideInFmGoal("scale changed");
            if (_igObject == null || _igSteps != null) { EnqueueBuild("goal", _igBuildAction ??= BuildInFmGoalQueued, true); return true; }
            if (now >= _gtNext)
            {
                _gtNext = now.AddMilliseconds(_gtUp ? 250 : 60);
                if (_gtUp && _gtLook != GoalSampleLook) DismissInFmGoal("another look");
                PollBandStyle();
                if (!_gtUp)
                {
                    // The worn scene is read from its file first; without it the plain plate would play.
                    bool ready = _fx == null ? GoalFxId == null : _fx.Broken || _fx.Art != null && _fx.Root != null && !_fx.Warming;
                    if (!ready && (now - _gtSince).TotalSeconds < 6) return true;
                    ShowGoalSample(now);
                }
                PlaceGoalBar();
            }
            AnimateInFmGoal(now);
            return true;
        }

        // The smallest words of the two names are 31 units at PairSize (22 of the sheet itself in the free scene); a band with its own lettering (no plate) keeps the older limit.
        private float GoalLeastZoom => GoalPlateLook ? Mathf.Clamp(12f / ((OurFxId == null ? 22f : 31f * PairSize) * LabSize * BasePanelScale()), .5f, 1f) : BasePanelScale() < 1f ? 1f : .8f;

        private string GoalSampleLook => GoalFxId + "|" + LabLookKey() + "|" + SceneWords.English;

        private int GoalShownHs => _gtUp ? Mathf.Max(_igHs, 0) + (_igHomeScored && _igHs <= 0 ? 1 : 0) : OffShown && _offHome ? _igHs - 1 : _igHs;
        private int GoalShownAs => _gtUp ? Mathf.Max(_igAs, 0) + (!_igHomeScored && _igAs <= 0 ? 1 : 0) : OffShown && !_offHome ? _igAs - 1 : _igAs;

        // goal-centre-v1 (jacob 12-23 "하면 정중앙"): in its first place the middle of the screen is the middle of the plate and the names together,
        // not of the plate's own box, which left the whole scene about 90 px low at 1080p. The room for the names is kept from the start, so
        // nothing moves when they come. The holder's lower padding does it: the scene still grows from the screen's middle, and a scene the
        // user has moved sits at the holder's top and is not touched.
        private void CentreGoal()
        {
            var v = _igBand;
            if (v == null || _igHolder == null) return;
            EdgeGoal();
            bool names = _igMode != IgMode.Var && _pair?.Broken != true; float drop = 0f;
            if (GoalLabOn)
            {   // shop scenes in their own units: the plates' middle is 321, their upper edge depends on the scene
                float top = GoalUpperEdge(GoalFxId);
                float row = GoalFxId switch { "manga" => 496f, "block" => 486f, "brush" => 476f, "snack" or "chant" => 474f, "groovy" or "net" => 470f, "flood" or "smoke" or "shutter" or "sea" => 468f, "mosaic" => 464f, "wcup" or "arena" => 470f, "kleague" => 488f, "news" => 458f, "gift" => 462f, "variety" => 484f, "dragon" => 474f, "space" => 468f, "trophy" => 462f, "marquee" or "stained" => 470f, "dancheong" or "origami" or "scratch" or "thunder" or "cake" => 468f, "isle" or "facup" or "shield" => 440f, "copa" => 434f, "bund" or "dsc" => 420f, "nova" or "roar" or "road" or "seri" or "coppa" or "sci" or "lcup" => 404f, "liga" or "sce" or "pokal" => 414f, var comp when CompArt.Of(comp) != null => 414f, _ => 466f };
                float middle = GoalFxId == null ? LabTop + (names ? LabHigh + RowHigh : LabHigh) / 2f : (names ? (top + row + PairCell * PairSize) / 2f : 321f) - FxTop;
                drop = (middle - LabBoxH / 2f) * v.Lab.U;
            }
            else if (!v.Styled && names) drop = (10f + PairCell * PairSize) / 2f * v.Width / PairWide;   // bands that write the scorer themselves are centred as they are
            _igHolder.style.paddingBottom = new StyleLength(2f * drop);
        }

        private static float GoalUpperEdge(string scene) => scene switch
        {
            "block" => 256f, "brush" => 205f, "flood" => 134f, "shutter" => 170f, "crst" or "hanji" or "dlab" or "metro" => 200f, "isle" or "nova" => 162f,
            "wcup" => 196f, "kleague" => 166f, "news" => 176f, "arena" => 132f, "gift" => 136f, "variety" => 132f, "dragon" => 118f, "space" => 160f, "trophy" => 126f, "marquee" => 133f, "dancheong" => 132f, "wave" => 180f, "stained" => 180f, "origami" => 140f, "scratch" => 183f, "thunder" => 134f, "blossom" => 150f, "cake" => 130f, var comp when CompArt.Of(comp) != null => 162f, _ => 190f
        };

        // How far the picture of a scene stays off the sides of its 1280 wide space.
        private static float GoalSideEdge(string scene) => scene switch
        {
            "manga" or "pulse" => 20f, "arena" or "chant" => 29f, "brush" => 37f, "wcup" => 44f, "block" => 50f, "grass" or "shutter" => 51f, "variety" => 110f, "dragon" or "space" => 20f, "trophy" => 55f, "seri" or "coppa" or "sci" => 46f, "pokal" => 48f, "dancheong" or "thunder" or "cake" => 30f, "isle" or "nova" => 66f, var comp when CompArt.Of(comp) != null => 66f, _ => 58f
        };

        // edge-free-v1 (jacob 12-26 "저 오른쪽위 밑으로 올리고싶은데 저기까지 안가"): the box of the scene is wider and higher than what is seen in it, and
        // it was the box that stopped at the edge of the screen. The mover is told how much of it is empty, so the plate itself reaches the edge.
        private void EdgeGoal(bool again = false)
        {
            var v = _igBand;
            if (v == null || _igCard == null) return;
            float side = 0f, right = 0f, top = 0f, bottom = 0f, w = v.Width, h = v.Height;
            if (GoalLabOn && v.Lab != null && w > 1f && h > 1f)
            {
                float u = v.Lab.U; string scene = GoalFxId;
                if (v.Folded) { h = PpPx(50f); side = right = Mathf.Max(0f, (w - 300f * u) * .5f); }
                // frame-fit-v1 (PC 12-26): a box pulled wider or higher than its scene has more empty room on the right and below.
                else if (scene == null) { side = SheetLeft * u; top = LabTop * u; bottom = Mathf.Max(0f, h - (LabTop + LabHigh) * u); }
                else { side = (GoalSideEdge(scene) - FxLeft) * u; top = scene == "manga" ? 0f : Mathf.Max(0f, GoalUpperEdge(scene) - FxTop) * u; bottom = Mathf.Max(0f, h - LabBoxH * u); }
                if (!v.Folded) right = side + Mathf.Max(0f, w - LabBoxW * u);
            }
            if (!_mvGoal.SetBlank(w, h, side, top, right, bottom) && !again) return;
            foreach (var on in new[] { _igDrag, _gtFrame })
            {
                if (on == null) continue;
                bool strip = ReferenceEquals(on, _igDrag); var s = on.style;
                s.left = new StyleLength(side + (strip ? PpPx(6f) : 0f)); s.right = new StyleLength(right + (strip ? PpPx(4f) : 0f));
                s.top = new StyleLength(top + (strip ? PpPx(2f) : 0f)); if (strip) continue;
                s.bottom = new StyleLength(bottom);
                if (!GoalNamed(v)) continue;
                var names = GoalNamesRect(v, new Rect(0f, 0f, w, h));   // the line round the sample takes the names in too
                s.top = new StyleLength(Mathf.Min(top, names.yMin)); s.bottom = new StyleLength(Mathf.Min(bottom, h - names.yMax));
            }
        }

        private void ShowGoalSample(DateTime now)
        {
            _gtUp = true; _gtLook = GoalSampleLook;
            SetGoalSide(LiveMatch.MatchNow?.mineHome ?? LiveMatch.CardNow?.MineHome ?? true, false);
            _igMode = IgMode.Band; _igBind = GoalBind.None; _igShownAt = now;
            _igBandOwnGoal = _igSettled = _igFullOpacity = false; _igHasIncident = true;
            _igRawName = SceneWords.English ? "Scorer" : "득점 선수"; _igRawAssist = SceneWords.English ? "Assister" : "도움 선수"; _igRawMin = "63";
            SetGoalText(_igBandHero, ref _igBandHeroCache, "GOAL!");
            BindGoalSides();
            if (string.IsNullOrWhiteSpace(_igHomeRaw)) SetGoalText(_igSideH, ref _igSideHCache, SceneWords.English ? "Us" : "우리 팀");
            if (string.IsNullOrWhiteSpace(_igAwayRaw)) SetGoalText(_igSideA, ref _igSideACache, SceneWords.English ? "Them" : "상대 팀");
            SetGoalText(_igBandScore, ref _igBandScoreCache, ScoreText(GoalShownHs) + " – " + ScoreText(GoalShownAs));
            SetGoalPair(new GoalPair(new GoalPair.Person(_igRawName, 9, null, 12, null), new GoalPair.Person(_igRawAssist, 7, null, null, 5), GoalPair.GoalKind.Goal, false, _igRawMin));
            BindGoalDetails();
            SetBandWidth(0f);
            _igCard.style.opacity = new StyleFloat(1f);
            SetScorerDisplay(_igCard, true);
            if (GoalLabOn) { _igBand.Lab.Serial = -1; StartGoalLab(LabKind.Goal, "GOAL!", null); BindGoalLab(); }
            RestoreOrdinaryBand();
            CentreGoal();
            MakeGoalBar();
            try { Plugin.L.LogInfo(FormattableString.Invariant($"[goal-place] sample up · {_gtLook} · {_mvGoal.R3Zoom:0.00}")); } catch (Exception) { }
        }

        // A line round the scene that can be pulled anywhere, and one bar at the edge of the screen.
        private void MakeGoalBar()
        {
            if (_gtBar == null)
            {
                bool move = (_moveOn || _uiThin) && !_moveBroken;
                _gtFrame = new VisualElement();
                _gtFrame.style.position = Position.Absolute;
                _gtFrame.style.left = _gtFrame.style.right = _gtFrame.style.top = _gtFrame.style.bottom = new StyleLength(0f);
                P4Border(_gtFrame, Mathf.Max(2f, 2f / PpPanelScale()), P4Rgb(0xFFCA64));
                _igCard.Add(_gtFrame);
                if (move) _mvGoal.AddHandle(_gtFrame);
                float u = Mathf.Clamp(Screen.height / 819f, .8f, 1.45f) / PpPanelScale();
                _gtU = u = Mathf.Min(u, (Screen.width / PpPanelScale() - 12f) / 660f);
                _gtBar = QuickBox(_igHolder.parent, u, 0, 0, 660, 48);
                _gtBar.pickingMode = PickingMode.Position;
                _gtBar.style.backgroundColor = new StyleColor(P4Rgb(0x121C28)); Round(_gtBar, 8 * u); P4Border(_gtBar, 1f * u, P4Rgb(0x3A4A5A));
                QuickLabel(_gtBar, u, 16, 0, 288, 48, "끌어서 옮기고, 모서리로 크기 조절", 12.6f, QuickText);
                GoalBarButton(u, 312, 32, "-", 18, () => _mvGoal.SetZoom(_mvGoal.R3Zoom - .1f));
                _gtSize = QuickLabel(_gtBar, u, 348, 0, 54, 48, "", 13.5f, QuickMint, true);
                GoalBarButton(u, 406, 32, "+", 18, () => _mvGoal.SetZoom(_mvGoal.R3Zoom + .1f));
                GoalBarButton(u, 454, 96, "처음 값으로", 12.6f, () => _ = System.Threading.Tasks.Task.Run(() => InFmCfg.SaveHttpJson("{\"resetPlace\":[\"goal\"]}")));
                GoalBarButton(u, 558, 88, "다 됐어요", 12.6f, () => EndGoalTest("done"), true);
            }
            SetScorerDisplay(_gtBar, !_arOn); SetScorerDisplay(_gtFrame, !_arOn);   // arrange-v1 has its own frames and bar
            EdgeGoal(true); _gtFrame.BringToFront(); _mvGoal.HeaderToFront();
            _gtTop = -1000f; _gtBar.style.top = new StyleLength(_gtTop);
        }

        private void GoalBarButton(float u, float x, float w, string text, float font, Action act, bool main = false)
        {
            var b = QuickLabel(_gtBar, u, x, 8, w, 32, text, font, main ? QuickInk : QuickText, true);
            b.style.backgroundColor = new StyleColor(P4Rgb(main ? 0xFFCA64 : 0x273644)); Round(b, 5 * u);
            b.pickingMode = PickingMode.Position;
            var cb = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(new Action<PointerDownEvent>(e =>
            {
                if (e.button != 0 || !_gtUp || !GameHasFocus()) return;
                e.StopPropagation();
                _gtUntil = DateTime.UtcNow.AddSeconds(GoalTestLife);
                try { act(); } catch (Exception) { EndGoalTest("error"); }
            }));
            b.RegisterCallback(cb, TrickleDown.TrickleDown);
            _gtEvents.Add(cb);
        }

        // At the bottom of the screen, or at the top while the scene itself stands low.
        private void PlaceGoalBar()
        {
            if (!_gtUp || _gtBar == null || _igCard == null) return;
            string size = Mathf.RoundToInt(_mvGoal.R3Zoom * 100f) + "%";
            if (_gtSize.text != size) _gtSize.text = size;
            float k = PpPanelScale(), sw = Screen.width / k, sh = Screen.height / k, h = 48f * _gtU, w = 660f * _gtU;
            var card = _igCard.worldBound;
            if (card.height < 2f || _mvGoal.Placing) return;
            float left = (sw - w) / 2f, top = card.yMax + card.height * .4f < sh * .9f - h ? sh * .9f - h : 60f * _gtU;   // the two names hang under the card; at the top it stays under the score and the quick settings button
            if (Mathf.Abs(_gtTop - top) > .5f) { _gtTop = top; _gtBar.style.left = new StyleLength(left); _gtBar.style.top = new StyleLength(top); }
        }
    }
}
