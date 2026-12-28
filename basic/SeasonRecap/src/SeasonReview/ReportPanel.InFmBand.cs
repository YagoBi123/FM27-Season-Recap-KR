using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Own only these four legacy textures and our lease on the R3 cache.
        // Portraits and club logos belong to the scorer/PP caches.
        private sealed class GoalBandView
        {
            public VisualElement Plate, ScorePlate, Lettering, HomeLogo, AwayLogo;
            public VisualElement FaceFrame, Ring, Photo, Badge, BadgeLogo;
            public Label Initials, BadgeLetter, Shirt;
            public VisualElement Moment;
            public GoalLab Lab;   // goal-lab-v1: the default look and every special goal
            public Texture2D WordTexture, BodyTexture, ScoreTexture, AgainstTexture;
            public Texture2D FaceShown, CrestShown, HomeShown, AwayShown;
            public string Player, FaceKey;
            public float Width, Height, NameWidth;
            public bool Folded, Ready, LegacyWordReady;
            public float BaseWidth;
            public BandR3 R3;
            public bool Styled => !string.IsNullOrEmpty(R3?.Style);
            public int Club = -1, Opponent = -1, Background = -1, AgainstInk = -1;
            public bool Home, Against;

            public void Release()
            {
                ReleaseBandArtR3();
                DropBandTexture(ref WordTexture);
                Lab?.Release();
                DropBandTexture(ref BodyTexture);
                DropBandTexture(ref ScoreTexture);
                DropBandTexture(ref AgainstTexture);
            }
        }

        // SM2 is another face of the existing band (goal-lab-v1). The drag header, close
        // button, saved position, lifetime checks and VAR owner stay in place.
        private long _smSerial = -1;
        private int _smHome = -1, _smAway = -1, _smOurBefore, _smTheirBefore;
        private FjData _smSource;
        private string _smWho, _smHelper, _smTime, _smPeriod;
        private bool _smProvisional;
        private int? _smCount, _smSeason;
        private FjMoment _smChoice;

        private FjMoment ResolveSharedMoment(FjCard card, FjData source, int? today, string period,
            int prevOur, int prevOpp, bool preview, bool preliminary = false)
        {
            if (preview) return FjMoments.Resolve(card, source, today, period, prevOur, prevOpp, true);
            if (card?.Score == null) return null;
            var s = card.Score;
            string who = source?.Who ?? card.Who?.FaceKey, helper = card.Ast?.Name;
            if (_smSerial == GoalEffectSerial && _smHome == s.Hs && _smAway == s.As &&
                _smOurBefore == prevOur && _smTheirBefore == prevOpp && ReferenceEquals(_smSource, source) &&
                _smWho == who && _smHelper == helper && _smTime == s.Min && _smCount == today &&
                _smSeason == card.Wm && _smPeriod == period && (!_smProvisional || preliminary)) return _smChoice;
            var decision = FjMoments.Resolve(card, source, today, period, prevOur, prevOpp, false);
            _smSerial = GoalEffectSerial; _smHome = s.Hs; _smAway = s.As;
            _smOurBefore = prevOur; _smTheirBefore = prevOpp;
            _smWho = who; _smHelper = helper; _smTime = s.Min;
            _smSource = source; _smCount = today; _smSeason = card.Wm;
            _smPeriod = period; _smProvisional = preliminary && card.MomentAt == 0;
            return _smChoice = decision;
        }

        // The band can bind before the scorer's photo. Do not flash GOAL! while
        // a verified title is waiting for the card. No retry in the animation tick.
        private bool ClaimedByGoalMoment()
        {
            // goal-lab-v1: a name that lands on a GOAL! already up still turns it into the special one, in place.
            bool late = _igBind == GoalBind.Refresh && _igMode == IgMode.Band && GoalLabOn && (DateTime.UtcNow - _igShownAt).TotalSeconds < 1.5;
            if (_igTheirs || (_igBind != GoalBind.Names && !late) || !_igHasIncident || _igBandOwnGoal ||   // opp-goal rebase: moments are for our goals only
               
                _igRawName == null || _goalVerdict is not { } verdict ||
                verdict.Serial != GoalEffectSerial || verdict.Hs != _igHs || verdict.As != _igAs) return false;
            var source = verdict.Feed;
            bool home = _igHomeScored;
            int ours = home ? _igHs : _igAs;
            int? count = ConfirmedGoalsToday(home, ours, _igRawName, source?.Tdy?.G);
            var model = source?.Card ?? new FjCard {
                Score = new FjScore { Side = home ? "h" : "a", Hs = _igHs, As = _igAs,
                    Home = _igHomeRaw, Away = _igAwayRaw, Min = _igRawMin ?? _igBindMinute },
                Who = new FjWho { FaceKey = _igRawName },
                Ast = string.IsNullOrEmpty(_igRawAssist) ? null : new FjAst { Name = _igRawAssist },
                Wm = source?.Sea?.G ?? (LiveHub.SeasonByName(_igRawName)?.Goals + count)
            };
            var pick = ResolveSharedMoment(model, source, count, _igGoalPeriod, _igBeforeOur, _igBeforeTheir, false, true);
            // sm2-fix1 (Fable 12-20): claim the centre only when the title will really show.
            // A label-only record, a folded/small card or a card that cannot come keeps GOAL!.
            if (pick == null || string.IsNullOrEmpty(pick.Word)) return false;
            // goal-lab-v1: the special goal plays at once in this same box; it no longer waits for the scorer card.
            if (_igBand?.Lab?.Ready == true && !_igBand.Folded) return ShowGoalMoment(pick, DateTime.UtcNow);
            if (_scorerOn && !_scorerBroken)
            {
                if (_fjView == null || _fjView.Compact || ScorerFolded ||
                    (((_moveOn || _uiThin) && !_moveBroken) && _mvScorer.IsClosed(_scorerMatchKey))) return false;
                DismissInFmGoal("scorer card takes over"); return true;
            }
            // In a mixed setup the web card is separate; this is still the only
            // owner of the centre. Respect the goal-only user switch.
            return source?.Card != null && ShowGoalMoment(pick, DateTime.UtcNow);
        }

        private void SuppressPendingGoalMoment()
        {
            if (_igMode == IgMode.Band && _scorerHs == _igHs && _scorerAs == _igAs) DismissInFmGoal("scorer card takes over");
        }

        private bool ShowGoalMoment(FjMoment moment, DateTime now)
        {
            var v = _igBand;
            if (_igMode == IgMode.Moment && v?.Lab?.Serial == LabGoalKey) return true;   // the card found it already playing
            if (!_igOn || !_goalOurs || _igBroken || _igSteps != null || v?.Lab?.Ready != true || !v.Ready || v.Folded ||
                _open || VarOn || OffShown || _igMode == IgMode.Check || _igMode == IgMode.Var || _igMode == IgMode.BandPullback ||
                string.IsNullOrEmpty(moment?.Word) || (!_scorerPreviewMode && GoalReplay)) return false;
            if (!_scorerPreviewMode && _scorerOn && !_scorerBroken && _scorerHs >= _igHs && _scorerAs >= _igAs)
            {
                // A scorer poll may beat the band's 250 ms poll. Consume this
                // released score once, so the next poll cannot revive GOAL.
                _igHs = _scorerHs; _igAs = _scorerAs;
                _igHomeRaw = _scorerHomeRaw; _igAwayRaw = _scorerAwayRaw;
            }
            if (_igMode != IgMode.Band)
            {
                // No band ran for this goal: take the side and the names from the card that opened it.
                SetGoalSide(LiveMatch.MatchNow?.mineHome ?? LiveMatch.CardNow?.MineHome ?? true, false);
                _igHasIncident = !string.IsNullOrWhiteSpace(_scorerActiveName); _igBandOwnGoal = false;
                _igRawName = _scorerActiveName; _igRawAssist = null;
            }
            _igMode = IgMode.Moment;
            _igBind = GoalBind.None;
            _igShownAt = now;
            string minute = (moment.Minute ?? "").Trim().TrimEnd('′', '\'');
            if (minute.Length > 0) SetGoalText(_igMinute, ref _igMinText, minute + "′");
            string word = moment.Word.Trim();
            if (word.Contains("HAT-TRICK") && !string.IsNullOrWhiteSpace(moment.Label)) word = moment.Label.Trim();   // only GOAL! stays in English (jacob 12-22)
            StartGoalLab(LabKindOf(moment), word.EndsWith("!", StringComparison.Ordinal) ? word : word + "!", moment.GoalTimes);
            BindGoalLab(moment);
            RestoreOrdinaryBand();
            _igCard.style.opacity = new StyleFloat(1f);
            SetScorerDisplay(_igCard, true);
            GoalPlateShown();
            return true;
        }

        private void ClearGoalMoment()
        {
            if (_igMode == IgMode.Moment) DismissInFmGoal("title over");
        }

        // FM corrected the scorer or the helper: the special word may be wrong now, the goal is not. The plate goes on as GOAL!.
        private void PlainGoalMoment()
        {
            if (_igMode != IgMode.Moment) return;
            if (_igBand?.Lab?.Ready != true || !GoalLabStock) { DismissInFmGoal("scorer corrected"); return; }
            _igMode = IgMode.Band;
            StartGoalLab(LabKind.Goal, "GOAL!", null);
            BindGoalLab();
            RestoreOrdinaryBand();
        }

        // Which face the card wears now: the data-lab one (default look, or any special goal) or the worn set's own band.
        private void RestoreOrdinaryBand()
        {
            if (_igBand == null) return;
            bool lab = GoalLabOn;
            SetScorerDisplay(_igBand.Moment, lab);
            SetScorerDisplay(_igBandClip, !lab);
        }

        private static void DropBandTexture(ref Texture2D texture)
        {
            try { if (texture != null) UnityEngine.Object.Destroy(texture); } catch (Exception) { }
            texture = null;
        }

        private static VisualElement BandBox(VisualElement parent)
        {
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            box.style.position = Position.Absolute;
            parent.Add(box);
            return box;
        }

        private Label BandLabel(VisualElement parent, Color ink, TextAnchor align = TextAnchor.MiddleCenter)
        {
            var text = GoalLabel("", PpPx(18f), ink, true);
            text.style.position = Position.Absolute;
            text.style.unityTextAlign = new StyleEnum<TextAnchor>(align);
            parent.Add(text);
            return text;
        }

        private static void BandRect(VisualElement item, float x, float y, float w, float h)
        {
            var s = item.style;
            s.left = x; s.top = y; s.width = w; s.height = h;
        }

        private static void BandCircle(VisualElement item, float x, float y, float d, float edge, Color color)
        {
            BandRect(item, x - d * .5f, y - d * .5f, d, d);
            Round(item, d * .5f);
            if (edge <= 0f) return;
            var s = item.style;
            s.borderTopWidth = s.borderBottomWidth = s.borderLeftWidth = s.borderRightWidth = new StyleFloat(edge);
            s.borderTopColor = s.borderBottomColor = s.borderLeftColor = s.borderRightColor = new StyleColor(color);
        }

        // Reflow only at build, fold and resize. The score and text columns gain room
        // independently of row height. Only the plate artwork follows both axes.
        private void LayoutGoalBand(float width, float height)
        {
            var v = _igBand;
            if (v == null || _igBandMeta == null) return;
            v.Width = width; v.Height = height;
            LayoutGoalLab();
            if (_igPlateUp || _gtUp) CentreGoal();   // its size changed while it stands
            if (GoalLabStock && v.Lab?.Ready == true) return;
            if (v.Styled) { LayoutR3Band(); return; }
            float x = width / IgBandBoxW, y = height / IgBandBoxH, u = Mathf.Min(x, y);
            float min = 11.5f / PpPanelScale();
            float scoreH = v.Folded ? PpPx(50f) : 50f * y;
            float scoreY = v.Folded ? 0f : 2f * y;
            float visible = v.Folded ? scoreH : height;
            _igCard.style.width = width;
            _igCard.style.height = visible;
            _igBandInner.style.width = _igBandInner.style.minWidth = new StyleLength(width);
            _igBandInner.style.height = visible;
            _igBandClip.style.width = width * (.01f * Mathf.Max(0f, _igBandLastWipe));
            BandRect(_igMainRow, 0, 0, width, height);
            BandRect(v.Plate, 0, 54 * y, width, 152 * y);

            BandRect(v.ScorePlate, 168 * x, scoreY, 414 * x, scoreH);
            BandRect(_igSideH, 184 * x, scoreY, 110 * x, scoreH);
            BandRect(_igSideA, 454 * x, scoreY, 112 * x, scoreH);
            BandRect(_igBandScore, 334 * x, scoreY, 81 * x, scoreH);
            FitBandText(_igSideH, _igSideHCache); FitBandText(_igSideA, _igSideACache);
            FitBandText(_igBandScore, _igBandScoreCache);
            float cy = scoreY + scoreH * .5f;
            BandCircle(v.HomeLogo, 310 * x, cy, 23 * u, 0, Color.clear);
            BandCircle(v.AwayLogo, 439 * x, cy, 23 * u, 0, Color.clear);

            var edge = _igTheirs ? EnsureContrast(_igTheirColor, Pc(9, 21, 39), 3f, false) : Pc(242, 169, 0);
            float cx = 116 * x;
            cy = 116 * y;
            BandCircle(v.FaceFrame, cx, cy, 156 * u, 2 * u, Pc(255, 247, 220));
            BandCircle(v.Ring, 76 * u, 76 * u, 145 * u, 5 * u, edge);
            BandCircle(v.Photo, 76 * u, 76 * u, 128 * u, 0, Color.clear);
            BandRect(v.Initials, 12 * u, 12 * u, 128 * u, 128 * u);
            v.Initials.style.fontSize = 44 * u;
            cx += 57 * u; cy += 57 * u;
            BandCircle(v.Badge, cx, cy, 48 * u, 3 * u, edge);
            BandRect(v.BadgeLetter, cx - 17 * u, cy - 17 * u, 34 * u, 34 * u);
            v.BadgeLetter.style.fontSize = Mathf.Max(min, 22 * u);
            BandRect(v.BadgeLogo, cx - 16 * u, cy - 16 * u, 32 * u, 32 * u);

            // The shorter 실점 headline leaves room for a name plus an own-goal marker.
            bool narrow = _igTheirs || 197 * x < 10.5f * BandMinFs();
            float word = (narrow ? 154 : 216) * u;
            BandRect(v.Lettering, (narrow ? 287 : 318) * x - word / 2, 122 * y - word / 5.4f, word, word / 2.7f);
            BandRect(_igBandHero, 207 * x, 76 * y, (narrow ? 160 : 216) * x, 92 * y);
            _igBandHero.style.fontSize = (narrow ? 31 : 40) * u;
            float column = (_igTheirs ? 380 : 459) * x;
            BandRect(_igMinute, column, 66 * y, 80 * x, 30 * y);
            BandRect(v.Shirt, column + 91 * x, 66 * y, 95 * x, 30 * y);
            _igMinute.style.fontSize = v.Shirt.style.fontSize = new StyleLength(Mathf.Max(min, 19 * u));
            v.NameWidth = (_igTheirs ? 314 : narrow ? 268 : 197) * x;
            BandRect(_igBandWho, (narrow ? 380 : 459) * x, 99 * y, v.NameWidth + 4 * x, 40 * y);
            FitBandText(_igBandWho, _igBandWhoCache);
            BandRect(_igBandMeta, column, 144 * y, 125 * x, 31 * y);
            _igBandMeta.style.fontSize = Mathf.Max(min, 19 * u);
            Round(_igMinute, 4 * u); Round(_igBandMeta, 3 * u);
        }

        // Refit from the complete incident strings, even after a worn set
        // takes over an open broadcast. No clipping through a name glyph.
        private void FitBandText(Label label, string text)
        {
            if (_igBand.Styled) return; // fitted together after the verdict's final text bind
            float x = _igBand.Width / IgBandBoxW, u = Mathf.Min(x, _igBand.Height / IgBandBoxH);
            bool score = ReferenceEquals(label, _igBandScore), scorer = ReferenceEquals(label, _igBandWho);
            float budget = scorer ? _igBand.NameWidth : (score ? 78f : 108f) * x;
            float nominal = (score ? 30f : scorer ? 28f : 20f) * u;
            if (scorer && _igTheirs && _igMode == IgMode.Band)
            {
                FitTheirBandName(text, budget, nominal);
                return;
            }
            float floor = BandMinFs();
            if (score)
            {
                if (text != null && BandEm(text) * floor > budget) text = text.Replace(" ", "");
            }
            else
            {
                bool player = scorer && _igMode == IgMode.Band && _igHasIncident && !_igBandOwnGoal;
                if (!player) floor = Mathf.Max(.7f * nominal, floor);
                text = BandNameText(NoEmoji(text ?? ""), player, budget / Mathf.Max(.7f * nominal, floor), false);
                if (text.Length > 0 && BandEm(text) * floor > budget)
                    text = System.Globalization.StringInfo.GetNextTextElement(text) + ".";
            }
            if (label.text != text) label.text = text ?? "";
            label.style.fontSize = Mathf.Max(floor, Mathf.Min(nominal, budget / BandEm(text)));
        }

        // Keep the marker attached to the surname even at 720p or a tight user zoom.
        private void FitTheirBandName(string text, float width, float size)
        {
            text = NoEmoji(text ?? "");
            if (_igHasIncident && BandEm(text) * BandMinFs() > width)
            {
                string own = SceneWords.English ? " (OG)" : " (자책)";
                text = _igBandOwnGoal && text.EndsWith(own, StringComparison.Ordinal)
                    ? LastPersonToken(text[..^own.Length]) + own : LastPersonToken(text);
            }
            if (_igBandWho.text != text) _igBandWho.text = text;
            _igBandWho.style.fontSize = Mathf.Min(size, width / BandEm(text));
        }

        private static string BandSituation(int ours, int theirs) =>
            ours == 1 && theirs == 0 ? "선제골" :
            ours == theirs ? "동점골" :
            ours == theirs + 1 ? "앞서가는 골" :
            ours > theirs ? "추가골" : "추격골";

        // Use the verdict already accepted by the existing observer. No independent name
        // polling, image decoding, delay, or rearming the presentation clock here.
        private void BindBandPlayer(string name)
        {
            var v = _igBand;
            bool home = _igHomeScored;
            string club = home ? _igHomeRaw : _igAwayRaw;
            v.Player = v.FaceKey = name;
            if (name != null && _goalVerdict is { } verdict && verdict.Serial == GoalEffectSerial &&
                verdict.Home == home && verdict.Hs == _igHs && verdict.As == _igAs && verdict.Name.Who == name)
                v.FaceKey = ScorerFaceKey(verdict.Feed, name);
            string number = name == null ? null : ScorerShirt(name, theirs: _igTheirs && !_igBandOwnGoal);
            v.Shirt.text = string.IsNullOrEmpty(number) ? "" : "#" + number;
            v.BadgeLetter.text = PpCrestLetter(club);
            v.Initials.text = name == null ? v.BadgeLetter.text : ScorerInitials(name);
            if (_igMode == IgMode.Band)
                SetGoalText(_igBandMeta, ref _igBandMetaCache,
                    SceneWords.Say(BandSituation(home ? _igHs : _igAs, home ? _igAs : _igHs)));
            UpdateBandPictures(v, home);
            if (v.Styled && _igMode == IgMode.Band) BindR3Band();
        }

        // Both clubs' crests, from whichever overlay already holds them.
        private void GoalCrests(out Texture2D h, out Texture2D a)
        {
            bool scorer = _scorerHomeRaw == _igHomeRaw && _scorerAwayRaw == _igAwayRaw;
            bool board = _ppHomeRaw == _igHomeRaw && _ppAwayRaw == _igAwayRaw &&
                (_ppCrestDate ?? "") == (LiveMatch.MatchNow?.date ?? "");
            h = scorer ? _scorerHomeLogo : null; a = scorer ? _scorerAwayLogo : null;
            if (board) { h ??= _ppCrestTex[0]; a ??= _ppCrestTex[1]; }
            // _scorerCrest always belongs to our club, including after a goal against us.
            if (scorer) { if (_igHomeScored != _igTheirs) h ??= _scorerCrest; else a ??= _scorerCrest; }
            if (_igTheirs && _bandCrestSession == OverlayMatchSerial)
            {
                if (_igHomeScored) h ??= _bandCrest; else a ??= _bandCrest;
            }
        }

        // Upload completion callback only, never called by the animation loop.
        private void RefreshBandArtwork()
        {
            try { RefreshPairPictures(); } catch (Exception) { }
            if (_igMode is IgMode.Band or IgMode.Moment or IgMode.Check && _igSteps == null && GoalLabOn)
            {
                try { BindGoalLab(_igMode == IgMode.Moment ? _smChoice : null); } catch (Exception) { }
                return;
            }
            if (_igMode != IgMode.Band || _igBind != GoalBind.None || _igSteps != null ||
                _igBand == null || _igBand.Player != (_igHasIncident && !_igBandOwnGoal && !PairNamesHim ? _igRawName : null)) return;
            try { UpdateBandPictures(_igBand, _igHomeScored); }
            catch (Exception) { } // a detached optional band cannot break the scorer's upload queue
        }

        private void UpdateBandPictures(GoalBandView v, bool home)
        {
            bool scorer = _scorerHomeRaw == _igHomeRaw && _scorerAwayRaw == _igAwayRaw;
            bool board = _ppHomeRaw == _igHomeRaw && _ppAwayRaw == _igAwayRaw &&
                (_ppCrestDate ?? "") == (LiveMatch.MatchNow?.date ?? "");
            GoalCrests(out var h, out var a);
            Texture2D badge = home ? h : a, face = null;
            if (v.Player != null)
            {
                if (scorer) TryLookupCachedScorerFace(v.FaceKey, v.Player, out face, theirs: _igTheirs && !_igBandOwnGoal);
                if (face == null && board && !_igTheirs)
                    _ppMvpFaceTexMap.TryGetValue(PpRowFaceMapKey(v.Player, _ppBuiltFour), out face);
            }
            BandImage(v.HomeLogo, null, ref v.HomeShown, h);
            BandImage(v.AwayLogo, null, ref v.AwayShown, a);
            if (!v.Styled) BandImage(v.BadgeLogo, v.BadgeLetter, ref v.CrestShown, badge);
            BandImage(v.Photo, v.Initials, ref v.FaceShown, face ?? badge, face != null && v.Player != null);   // no photo → the crest, not two letters
        }

        private static void BandImage(VisualElement image, Label fallback, ref Texture2D shown, Texture2D next, bool face = false)
        {
            if (next != null && !ReferenceEquals(shown, next)) { if (face) SetFacePicture(image, next); else { ClearFaceFit(image); SetPicture(image, next); } }
            shown = next;
            SetScorerDisplay(image, next != null);
            if (fallback != null) SetScorerDisplay(fallback, next == null);
        }

        private void ApplyBandPalette(bool allowStyleChange = true)
        {
            var v = _igBand;
            if (allowStyleChange && SelectR3Band(v)) return;
            if (GoalLabStock && v.Lab?.Ready == true) { RestoreOrdinaryBand(); return; }   // goal-lab-v1 has its own art
            bool cancel = _igMode == IgMode.Var || _igMode == IgMode.BandPullback;
            bool changedSide = v.Against != _igTheirs;
            if (changedSide)
            {
                v.Against = _igTheirs;
                LayoutGoalBand(v.Width, v.Height);
            }
            if (_igTheirs)
            {
                // Its own picture leaves the pre-baked home artwork intact for the next goal.
                var ink = Pc(9, 21, 39);
                Texture2D against = null;
                if (GoalPlateLook)
                {
                    int their = BandRgb(CastBand(_igTheirColor));
                    if (v.AgainstTexture == null || v.AgainstInk != their)
                    {
                        DropBandTexture(ref v.AgainstTexture);
                        v.AgainstTexture = BakeBandGlass(their, their);
                        v.AgainstInk = their;
                    }
                    against = v.AgainstTexture;
                }
                BandSurface(v.Plate, against, Color.Lerp(ink, _igTheirColor, .24f));
                BandSurface(v.ScorePlate, null, ink);
                Round(v.ScorePlate, against != null ? 10f * v.Height / IgBandBoxH : 0f);
                _igBandScore.style.color = new StyleColor(Color.white);
                _igMinute.style.backgroundColor = new StyleColor(ink);
                _igBandHero.style.color = new StyleColor(cancel ? Pc(255, 154, 146) : Color.white);
                _igBandMeta.style.backgroundColor = new StyleColor(_igTheirColor);
                _igBandMeta.style.color = new StyleColor(RelLum(_igTheirColor) >= .179f ? Color.black : Color.white);
                return;
            }
            var d = LiveMatch.MatchNow;
            bool home = d?.mineHome ?? LiveMatch.CardNow?.MineHome ?? true;
            var look = PieceLook("goal");
            bool stock = GoalPlateLook;
            var club = BoardColor(home ? d?.HomePrimary : d?.AwayPrimary, TryGetOurClubColor() ?? look.ClubEdge);
            var opp = BoardColor(home ? d?.AwayPrimary : d?.HomePrimary, look.OpponentEdge);
            // goal-glass-v1 (jacob 12-22 '가운데 goal 이거도'): the stock band is the board's glass panel.
            var bg = stock ? Pc(14, 17, 23) : DarkenForContrast(look.Bg, .16f);
            Round(v.ScorePlate, 0f);
            int primary = BandRgb(club), other = BandRgb(opp), baseInk = BandRgb(bg);

            bool bodyChanged = v.Club != primary || v.Background != baseInk;
            if (bodyChanged)
            {
                DropBandTexture(ref v.BodyTexture);
                v.BodyTexture = stock ? BakeBandGlass(BandRgb(CastBand(club)), 0xf6b73c) : BakeBandBody(primary, baseInk);
                v.Background = baseInk;
            }
            if (bodyChanged || changedSide)
            {
                BandSurface(v.Plate, v.BodyTexture, bg);
                _igMinute.style.backgroundColor = new StyleColor(DarkenForContrast(club, .16f));
            }
            bool scoreChanged = bodyChanged || v.Club != primary || v.Opponent != other || v.Home != home;
            if (scoreChanged)
            {
                DropBandTexture(ref v.ScoreTexture);
                v.ScoreTexture = stock
                    ? BakeBandGlassScore(BandRgb(CastBand(home ? club : opp)), BandRgb(CastBand(home ? opp : club)))
                    : BakeBandScore(home, primary, other, BandRgb(DarkenForContrast(club, .14f)));
                v.Club = primary; v.Opponent = other; v.Home = home;
            }
            if (scoreChanged || changedSide)
            {
                BandSurface(v.ScorePlate, v.ScoreTexture, Pc(17, 36, 59));
                _igBandScore.style.color = new StyleColor(v.ScoreTexture != null ? Pc(9, 21, 39) : Color.white);
            }
            _igBandHero.style.color = new StyleColor(cancel ? Pc(255, 154, 146) : Color.white);
            _igBandMeta.style.backgroundColor = new StyleColor(stock ? Pc(255, 202, 82) : look.Accent);
            _igBandMeta.style.color = new StyleColor(!stock && RelLum(look.Accent) < .18f ? Color.white : Pc(25, 24, 18));
        }

        private static void BandSurface(VisualElement box, Texture2D image, Color fallback)
        {
            box.style.backgroundColor = new StyleColor(image != null ? Color.clear : fallback);
            if (image != null) SetPicture(box, image);
            else box.style.backgroundImage = new StyleBackground(StyleKeyword.None);
        }

        private static int BandRgb(Color c) => (Mathf.RoundToInt(c.r * 255f) << 16)
            | (Mathf.RoundToInt(c.g * 255f) << 8) | Mathf.RoundToInt(c.b * 255f);

        // Horizontal runs are baked once per palette in the panel's queue. The existing
        // upload path makes a single bulk transfer instead of one interop call per pixel.
        private sealed class BandBitmap
        {
            private readonly int _w, _h;
            private readonly byte[] _rgba;
            public BandBitmap(int w, int h) { _w = w; _h = h; _rgba = new byte[w * h * 4]; }

            public void Run(int y, int x0, int x1, int rgb, byte alpha = 255)
            {
                int row = (_h - 1 - y) * _w;
                int end = 4 * (row + Math.Min(_w, x1));
                for (int i = 4 * (row + Math.Max(x0, 0)); i < end; i += 4)
                {
                    _rgba[i] = (byte)(rgb >> 16);
                    _rgba[i + 1] = (byte)((rgb >> 8) & 255);
                    _rgba[i + 2] = (byte)(rgb & 255);
                    _rgba[i + 3] = alpha;
                }
            }

            public Texture2D Bake(ReportPanel panel)
            {
                Texture2D tex = null;
                try
                {
                    tex = panel.UploadPicture(null, new ArtworkPixels(_w, _h, _rgba), null, allowNativeFallback: false);
                    if (tex == null) return null;
                    tex.hideFlags = HideFlags.HideAndDontSave;
                    tex.wrapMode = TextureWrapMode.Clamp;
                    tex.filterMode = FilterMode.Bilinear;
                    return tex;
                }
                catch (Exception) { DropBandTexture(ref tex); return null; }
            }
        }

        private Texture2D BakeBandBody(int club, int bg)
        {
            var art = new BandBitmap(720, 152);
            for (int y = 0; y < 149; y++)
            {
                int dx = (y * 41 + 71) / 142;
                if (y >= 8) art.Run(y, 46 - dx, 706 - dx, 0x040c19, 165);
                if (y >= 142) continue;
                art.Run(y, 43 - dx, 705 - dx, y < 136 ? bg : club);
                art.Run(y, 43 - dx, 200 - dx, club);
                art.Run(y, 200 - dx, 214 - dx, 0xf2a900);
                art.Run(y, 217 - dx, 220 - dx, 0xffd566);
                art.Run(y, 661 - dx, 677 - dx, 0x1c304e);
                art.Run(y, 678 - dx, 705 - dx, club);
                art.Run(y, 710 - dx, 720 - dx, 0xf2a900);
                if (y >= 24 && y < 113) art.Run(y, 455 - dx, 457 - dx, 0x45617e);
                if (y < 136) continue;
                art.Run(y, 43 - dx, 425 - dx, 0xf2a900);
                art.Run(y, 434 - dx, 447 - dx, 0xffd567);
                art.Run(y, 454 - dx, 460 - dx, 0xffd567);
            }
            return art.Bake(this);
        }

        private const int GlassInk = 0x0e1117;

        private static int GlassMix(int from, int to, float t)
        {
            t = Mathf.Clamp01(t);
            int r = (int)(((from >> 16) & 255) * (1f - t) + ((to >> 16) & 255) * t + .5f);
            int g = (int)(((from >> 8) & 255) * (1f - t) + ((to >> 8) & 255) * t + .5f);
            int b = (int)((from & 255) * (1f - t) + (to & 255) * t + .5f);
            return r << 16 | g << 8 | b;
        }

        // How far a rounded corner of radius r pulls the row in.
        private static int GlassInset(int y, int h, int r)
        {
            int edge = Math.Max(0, r - Math.Min(y, h - 1 - y));
            return r - (int)Math.Sqrt(r * r - edge * edge);
        }

        // goal-glass-v1: straight rounded panel, the club colour fading out to the right, one rule below.
        private Texture2D BakeBandGlass(int club, int rule)
        {
            const int W = 720, H = 152;
            var art = new BandBitmap(W, H);
            var column = new int[W];
            for (int x = 0; x < W; x++) column[x] = GlassMix(club, GlassInk, Mathf.Pow(x / 520f, .8f));
            for (int y = 0; y < H; y++)
            {
                int inset = GlassInset(y, H, 16);
                if (y >= H - 5) { art.Run(y, inset, W - inset, rule); continue; }
                for (int x = inset; x < W - inset; x++) art.Run(y, x, x + 1, column[x], 245);
                if (y < 2) art.Run(y, inset, W - inset, 0x4a505c);
            }
            return art.Bake(this);
        }

        // Both clubs' colours run in from the ends; the score sits on a gold block.
        private Texture2D BakeBandGlassScore(int left, int right)
        {
            const int W = 414, H = 50;
            var art = new BandBitmap(W, H);
            var column = new int[W];
            for (int x = 0; x < W; x++)
                column[x] = x < 207 ? GlassMix(left, GlassInk, x / 190f) : GlassMix(right, GlassInk, (W - 1 - x) / 190f);
            for (int y = 0; y < H; y++)
            {
                int inset = GlassInset(y, H, 10);
                for (int x = inset; x < W - inset; x++) art.Run(y, x, x + 1, column[x], 245);
                art.Run(y, 168, 246, 0xf6b73c);
            }
            return art.Bake(this);
        }

        private Texture2D BakeBandScore(bool home, int primary, int opponent, int darkClub)
        {
            var art = new BandBitmap(414, 50);
            for (int y = 0; y < 50; y++)
            {
                int dx = (y * 15 + 25) / 50;
                art.Run(y, 15 - dx, 172 - dx, y < 3 ? (home ? primary : opponent) : home ? darkClub : 0x11243b);
                art.Run(y, 256 - dx, 414 - dx, y < 3 ? (home ? opponent : primary) : home ? 0x11243b : darkClub);
                art.Run(y, 168 - dx, 172 - dx, home ? 0xf2a900 : opponent);
                art.Run(y, 256 - dx, 259 - dx, home ? opponent : 0xf2a900);
                art.Run(y, 172 - dx, 256 - dx, 0xf5f8fc);
            }
            return art.Bake(this);
        }

        // Draw the same condensed GOAL! lettering as the mockup, including its diagonal,
        // at 2x. No rotated transforms or dependency on an installed display font.
        private Texture2D BakeBandWord()
        {
            var art = new BandBitmap(448, 160);
            for (int y = 2; y < 158; y++)
            {
                int x = 20 - (y * 12 + 50) / 100;
                int edge = Math.Max(0, 30 - Math.Min(y - 2, 157 - y));
                int round = 30 - (int)Math.Sqrt(900 - edge * edge);
                int inside = Math.Max(0, 8 - Math.Min(y - 34, 125 - y));
                inside = inside >= 8 ? 8 : 8 - (int)Math.Sqrt(64 - inside * inside);

                // G and O
                art.Run(y, x + 4 + round, x + 104 - round, 0xffffff);
                art.Run(y, x + 116 + round, x + 218 - round, 0xffffff);
                if (y >= 34 && y < 126)
                {
                    art.Run(y, x + 42 + inside, x + 68 - inside, 0xffffff, 0);
                    art.Run(y, x + 154 + inside, x + 180 - inside, 0xffffff, 0);
                    if (y >= 52 && y < 68) art.Run(y, x + 52, x + 105, 0xffffff, 0);
                    if (y >= 68 && y < 96) art.Run(y, x + 56, x + 72, 0xffffff);
                }
                if (y < 4 || y >= 156) continue;
                // A, L, !
                art.Run(y, x + 252 - (y - 4) * 34 / 152, x + 300 + (y - 4) * 24 / 152, 0xffffff);
                if (y >= 44 && y < 102)
                    art.Run(y, x + 276 - (y - 44) * 12 / 58, x + 276 + (y - 44) * 6 / 58, 0xffffff, 0);
                if (y >= 132) art.Run(y, x + 260 - (y - 132) / 6, x + 284 + (y - 132) / 12, 0xffffff, 0);
                art.Run(y, x + 330, x + (y >= 122 ? 390 : 368), 0xffffff);
                if (y < 110) art.Run(y, x + 392 + y / 14, x + 428, 0xffffff);
                if (y >= 122) art.Run(y, x + 400, x + 428, 0xffffff);
            }
            return art.Bake(this);
        }
    }
}
