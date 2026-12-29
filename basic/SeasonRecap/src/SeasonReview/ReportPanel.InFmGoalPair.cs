using System;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // goal-pair-v1 (jacob 12-23 "우리 goal에 골 넣은 선수랑 어시 선수 나오는방식으로", "테마마다 어울리게", "간단하게 시즌n호골 시즌n호어시"): the scorer
    // and the assister in one row under the goal plate, in the look of the plate that is playing. FM's own caption makes room for it.
    // It only reads _goalPair, never waits for it and never changes the plate: names may arrive late, an assister later still.
    internal sealed partial class ReportPanel
    {
        private const float PairCell = 130f, PairMain = 676f, PairLeft = 66f, PairWide = 1148f;
        private const float RowHigh = 92f, RowFace = 72f, RowText = 88f, RowCut = 593f;   // goal-one-v1: the free scene's names, a row of the sheet itself (units of the sheet)
        private const float PairSize = .7f;   // pair-small-v1 (jacob 12-23 17:16 KST "저 네모들 좀더 작게", "30퍼까지도 괜찮을듯"): the two cells beside the plate's own size

        private sealed class PairMan
        {
            internal LabPart Part;
            internal VisualElement Base, Back, Photo, Shirt, Plate, Edge;
            internal Label ShirtNo, Name, Sub, Chip;
            internal Texture2D PlateArt, Shown;
            internal string Who, FaceKey, No, Line, Note, Min;   // Line, Note, Min: the words of the sheet's row, put together in LayoutSheetRow
            internal bool Theirs, Ours, Golden;
            internal string Club;
            internal float X, W;   // units
        }

        private sealed class PairRow
        {
            internal VisualElement Root; internal LabPart Stage, Ground, Split;
            internal readonly PairMan[] Men = new PairMan[2];
            internal string Style;                 // "row-<scene>", "pill" for the row of the free sheet, or "" for the flat cells of the other bands
            internal bool Pill => Style == "pill";
            internal GoalFxArt Art; internal Task<GoalFxArt> Loading; internal Texture2D ShirtArt;
            internal int PlateKind = -1, PlateClub = -1;
            internal InFmLook Look; internal Color Club;
            internal long Goal = -1; internal int Bound = -1;
            internal bool Up, Settled, HelperOnly, Broken, Over; internal int Looked;
            internal float U = 1f, Slide;
            internal DateTime In, HelperIn;
        }

        private PairRow _pair;

        // Freeze the identity and number at release. A late POST cannot change the word or
        // start an introduction halfway through a goal. A withdrawal changes LabGoalKey.
        private int _clubNumber, _clubMatch = -1;
        private long _clubKey = -1;
        private bool _clubPending, _clubHero;
        private const float ClubLead = 1.60f; // .20s on the old number, .40s for one step, 1s still
        private LabPart _clubDigit;
        private Label _clubText;
        private VisualElement _clubParent;
        private int ClubNumber => !_gtUp && !_igTheirs && !VarOn && _igMode is IgMode.Band or IgMode.Moment &&
            _clubMatch == OverlayMatchSerial && _clubKey == LabGoalKey ? _clubNumber : 0;
        private bool ClubGold => ClubNumber > 0 && ClubNumber % 50 == 0;
        private string ClubSuffix => SceneWords.English ? "Club #" + ClubNumber : "구단 " + ClubNumber + "호";

        private void LatchClubGoal()
        {
            if (_gtUp || _scorerPreviewMode || _igTheirs || _igMode is not (IgMode.Band or IgMode.Moment) ||
                _clubMatch == OverlayMatchSerial && _clubKey == LabGoalKey) return;
            _clubKey = LabGoalKey; _clubMatch = OverlayMatchSerial;
            _clubNumber = 0; _clubPending = false;
            var d = LiveMatch.MatchNow;
            if (d == null || d.done || d.home != _igHomeRaw || d.away != _igAwayRaw || d.mineHome != _igHomeScored ||
                GoalShootout(d.period, d.time) || GoalReplay || VarOn || string.Equals(d.replay, "True", StringComparison.OrdinalIgnoreCase)) return;
            _clubNumber = LiveServer.ClubGoalNumber(d.date, d.home, d.away, d.mineHome, d.mineHome ? _igHs : _igAs);
            _clubPending = _clubNumber > 0 && _clubNumber % 100 == 0 && !_igBand.Folded;
        }

        // Use the existing plate clock. Art that arrives asynchronously starts the same
        // lead-in from its first picture. No clock carries over to a check or cancellation.
        private float BeginClubLead(float age)
        {
            if (!_clubPending) return age;
            _clubPending = false;
            if (ClubNumber <= 0 || _igBand.Folded) return age;
            _igShownAt = _igShownAt.AddSeconds(ClubLead);
            return age - ClubLead;
        }

        private void StopClubLead()
        {
            _clubPending = false;
            _clubDigit?.Hide();
            if (!_clubHero) return;
            _clubHero = false;
            if (_igBand == null || _igBandHero == null) return;
            bool art = _igBand.Styled ? _igBand.R3.HasWord : _igBand.WordTexture != null;
            _igBandHero.text = _igBandHeroCache ?? "";
            bool visible = !_igBand.Styled || !_igBandOwnGoal;
            SetScorerDisplay(_igBandHero, !art && visible);
            SetScorerDisplay(_igBand.Lettering, art && visible);
        }

        // Two adjacent numbers share the existing word slot, never its surrounding art.
        private void ClubStep(float age, float x, float y, float w, float h, Color ink)
        {
            var parent = _clubHero ? _igMainRow : _igCard;
            if (_clubDigit == null || _clubParent != parent)
            {
                if (_clubDigit != null) { _clubDigit.Hide(); _clubText.RemoveFromHierarchy(); }
                _clubParent = parent;
                _clubDigit = LabLabel(parent, out _clubText, ink);
            }
            float p = LabSeg(age + ClubLead, .20f, .40f);
            bool next = p >= .5f;
            string number = (_clubNumber - (next ? 0 : 1)).ToString(System.Globalization.CultureInfo.InvariantCulture);
            if (_clubText.text != number)
            {
                _clubText.style.color = new StyleColor(ink);
                _clubText.text = number;
                _clubText.style.fontSize = Mathf.Min(h * .73f, w / (BandEm(number) * 1.15f));
                BandRect(_clubText, x, y, w, h);
            }
            _clubDigit.Pose(0, (next ? 1f - p : -p) * h * .48f, Mathf.Abs(2f * p - 1f));
        }

        // True only while the names really are on screen, so FM's own caption stays whenever ours could not come.
        internal bool GoalPeopleShowing => _pair?.Up == true || FoeLineNamed ||
            _igBand?.Styled == true && _igMode == IgMode.Band && _igBind is GoalBind.None or GoalBind.Refresh && _igHasIncident;

        // The usual band writes the scorer itself. With the row under it, it names the club, so nobody is on screen twice.
        private bool PairNamesHim => !_igBandOwnGoal && _igBand?.Styled == false && !GoalLabOn && _pair?.Broken != true && _goalPair?.Scorer?.Name is { Length: > 0 };

        private void ReleaseGoalPair()
        {
            var r = _pair; _pair = null;
            if (r == null) return;
            DropPairArt(r);
            try { r.Root?.RemoveFromHierarchy(); } catch (Exception) { }
        }

        private static void DropPairArt(PairRow r)
        {
            foreach (var man in r.Men) { if (man != null) DropBandTexture(ref man.PlateArt); }
            DropBandTexture(ref r.ShirtArt);
            r.PlateKind = r.PlateClub = -1; r.Art = null; r.Loading = null; r.Broken = false;
        }

        private void HideGoalPair()
        {
            var r = _pair;
            if (r == null || !r.Up && r.Bound < 0) return;
            r.Up = false; r.Bound = -1; r.Goal = -1;
            SetScorerDisplay(r.Root, false);
            if (r.Pill && _igBand?.Lab is { Ready: true } sheet) { ShapeSheet(sheet); PlaceLabLine(sheet); }
        }

        // After the plate's own frame. Costs a few comparisons while nothing changes.
        private void TickGoalPair(DateTime now)
        {
            var g = _goalPair; var v = _igBand;
            if (v == null) return;
            bool plate = _igMode is IgMode.Band or IgMode.Moment or IgMode.Check && _igBind is GoalBind.None or GoalBind.Refresh && !v.Folded;
            if (!plate || FoeLineUp || g?.Scorer?.Name is not { Length: > 0 }) { HideGoalPair(); return; }
            bool lab = GoalLabOn, scene = lab && _fx?.Active == true, letters = !lab && v.Styled;
            if (scene && _fx.Live == null) return;                                   // the clock starts with the first picture
            if (letters && (g.Assist == null || v.R3?.Style == "g")) { HideGoalPair(); return; }   // those bands write the scorer, one of them both
            try
            {
                float age = (float)(now - _igShownAt).TotalSeconds, total = (float)GoalTotalNow();
                if (age < 0f) return;
                var r = _pair ??= new PairRow();
                string style = scene ? GoalFxArt.RowMark + _fx.Id : lab ? "pill" : "";
                if (style != r.Style) DressPair(r, style);
                if (r.Broken) return;
                if (r.Loading != null)
                {
                    if (!r.Loading.IsCompleted) return;
                    var done = r.Loading; r.Loading = null;
                    r.Art = done.IsCompletedSuccessfully ? done.Result : null;
                    if (r.Art == null) { FailGoalPair(done.Exception?.GetBaseException().Message ?? "no art"); return; }
                }
                float start = scene && _fx.Live.Bar is { } bar ? bar.Settle - .35f : _igMode == IgMode.Check ? scene ? 1.2f : .5f : _igMode != IgMode.Moment ? lab ? scene ? 1.2f : 1.05f : .7f : scene ? 1.6f : LabPre(v.Lab.Kind) + 1.05f;
                if (age < start || total - age < .8f && !r.Up) return;               // a name in the last moment stays away
                if (r.Goal != LabGoalKey) { HideGoalPair(); r.Goal = LabGoalKey; }
                if (r.Bound != _goalPairSerial) BindGoalPair(r, g, now, letters);
                else if ((_gtUp || _mvGoal.Placing) && unchecked(Environment.TickCount - r.Looked) > 120 && PairOver(r) != r.Over) { LayoutGoalPair(r); if (_gtUp) EdgeGoal(true); }   // it changes sides while the scene is pulled down
                AnimateGoalPair(r, now, total - age);
            }
            catch (Exception e) { FailGoalPair(e.GetBaseException().Message); }
        }

        private void FailGoalPair(string why)
        {
            if (_pair == null) return;
            HideGoalPair(); _pair.Broken = true;
            try { Plugin.L.LogWarning("[goal-pair] " + _pair.Style + " off, the plate plays alone: " + why); } catch (Exception) { }
            if (_igBand?.Styled == false && !GoalLabOn && _igMode == IgMode.Band && _igHasIncident) Try(BindGoalDetails);
        }

        private void DressPair(PairRow r, string style)
        {
            HideGoalPair(); DropPairArt(r);
            r.Style = style;
            if (r.Root == null) MakeGoalPair(r);
            if (_clip) r.Root.style.overflow = r.Pill ? _hidden : new StyleEnum<Overflow>(Overflow.Visible);   // the row drops out from under the sheet
            if (style.Length > 0 && !r.Pill) r.Loading = Task.Run(() => GoalFxArt.Load(style));   // System only on this worker
        }

        private void MakeGoalPair(PairRow r)
        {
            r.Root = BandBox(_igCard);
            r.Stage = LabBox(r.Root);
            r.Ground = LabBox(r.Stage.Box); r.Split = LabBox(r.Stage.Box);
            SetScorerDisplay(r.Root, false);
            for (int i = 1; i >= 0; i--)
            {
                var m = r.Men[i] = new PairMan();
                m.Part = LabBox(r.Stage.Box);
                m.Base = BandBox(m.Part.Box);
                m.Back = BandBox(m.Part.Box);
                if (_clip) m.Back.style.overflow = _hidden;
                m.Photo = BandBox(m.Back);
                m.Shirt = BandBox(m.Back);
                m.ShirtNo = BandLabel(m.Shirt, Color.white);
                m.Plate = BandBox(m.Part.Box);
                m.Edge = BandBox(m.Part.Box);
                m.Name = BandLabel(m.Part.Box, Color.white, TextAnchor.MiddleLeft);
                m.Sub = BandLabel(m.Part.Box, Color.white, TextAnchor.MiddleLeft);
                m.Chip = BandLabel(m.Part.Box, Color.white);
            }
        }

        // ---- content ----

        private void BindGoalPair(PairRow r, GoalPair g, DateTime now, bool letters)
        {
            bool flat = r.Style.Length == 0 || r.Pill, first = !r.Up, had = r.Up && r.Men[1].Who != null;
            bool own = g.Kind == GoalPair.GoalKind.Own;
            int kind = g.Theirs ? 2 : _igMode == IgMode.Moment ? 1 : 0, club = flat ? BandRgb(GoalPairClub(g.Theirs != own)) : GoalFxClub();
            r.HelperOnly = letters; r.Club = GoalPairClub(false); r.Look = r.Pill ? default : flat ? letters ? FamilyLook("goal") : PieceLook("goal") : r.Look;
            if (!flat && (r.PlateKind != kind || r.PlateClub != club)) PaintPairPlates(r, kind, club);
            FillPairMan(r, 0, g.Scorer, g.Theirs != own, kind, club,
                VarOn ? SceneWords.Say("판정을 기다려요") : own ? SceneWords.OwnGoal(g.Theirs) : SceneWords.Season(true, g.Scorer.SeasonGoals), g.Kind == GoalPair.GoalKind.Penalty ? SceneWords.Say("페널티") : "");
            string min = g.Minute?.Trim().TrimEnd('\'', '′') ?? ""; r.Men[0].Min = min.Length > 0 ? min + "′" : "";
            var helper = own || string.IsNullOrWhiteSpace(g.Assist?.Name) ? null : g.Assist;
            FillPairMan(r, 1, helper, g.Theirs, kind, club, helper == null ? "" : VarOn && !r.Pill ? SceneWords.Say("판정을 기다려요") : SceneWords.Season(false, VarOn ? null : helper.SeasonAssists), "");
            r.Bound = _goalPairSerial; r.Settled = false; r.Up = true;
            if (first) { r.In = now; r.HelperIn = now.AddSeconds(letters ? 0 : r.Pill ? .1 : .2); }
            else if (!had && helper != null) r.HelperIn = now.AddSeconds(.12);      // the scorer moves over, then the assister comes in
            LayoutGoalPair(r);
            RefreshPairPictures();
            SetScorerDisplay(r.Root, true);
            if (first) try { Plugin.L.LogInfo(FormattableString.Invariant($"[goal-pair] up · {(r.Pill ? "pill " + LabLookId : flat ? r.Look.Id : r.Style)} · assist {helper != null} · {(now - _igShownAt).TotalSeconds:0.0} s in")); } catch (Exception) { }
            if (PairNamesHim && _igBand.Player != null) BindGoalDetails();           // the name came first: the band hands it over
        }

        private Color GoalPairClub(bool theirs)
        {
            var d = LiveMatch.MatchNow;
            bool home = (d?.mineHome ?? LiveMatch.CardNow?.MineHome ?? true) != theirs;
            return DarkenForContrast(BoardColor(home ? d?.HomePrimary : d?.AwayPrimary, theirs ? Pc(68, 80, 106) : TryGetOurClubColor() ?? Pc(213, 18, 46)), .25f);
        }

        private void PaintPairPlates(PairRow r, int kind, int club)
        {
            for (int i = 0; i < 2; i++)
            {
                DropBandTexture(ref r.Men[i].PlateArt);
                var p = r.Art.RowPlate(i, kind, club, true);
                SetPicture(r.Men[i].Plate, r.Men[i].PlateArt = BakeLabPixels(p.W, p.H, p.Rgba) ?? throw new Exception("no texture"));
            }
            DropBandTexture(ref r.ShirtArt);
            var s = r.Art.RowPlate(2, kind, club, true);
            r.ShirtArt = BakeLabPixels(s.W, s.H, s.Rgba);
            foreach (var man in r.Men) if (r.ShirtArt != null) SetPicture(man.Shirt, r.ShirtArt);
            r.PlateKind = kind; r.PlateClub = club;
        }

        private void FillPairMan(PairRow r, int i, GoalPair.Person who, bool theirs, int kind, int club, string line, string chip)
        {
            var m = r.Men[i]; var spec = r.Art?.Row;
            m.Who = who?.Name?.Trim(); m.Theirs = theirs;
            SetScorerDisplay(m.Part.Box, m.Who != null && !(i == 0 && r.HelperOnly));
            if (m.Who == null) return;
            m.FaceKey = i == 0 && _goalVerdict is { } verdict && verdict.Serial == GoalEffectSerial && verdict.Name.Who == who.Name ? ScorerFaceKey(verdict.Feed, who.Name) : m.Who;
            string no = who.No is > 0 and <= 999 ? who.No.Value.ToString(System.Globalization.CultureInfo.InvariantCulture) : theirs ? null : ScorerShirt(m.Who);
            m.No = no;
            Color Ink(string[] list, int at) { int rgb = r.Art.RowInk(list[at], kind, club); return Pc((byte)(rgb >> 16), (byte)(rgb >> 8), (byte)rgb); }
            bool flat = spec == null; var lab = r.Pill ? _igBand.Lab.Look : null;
            m.Name.style.color = new StyleColor(lab != null ? LabInk(lab.Text) : flat ? r.Look.Text : Ink(spec.Name, 0));
            m.Sub.style.color = new StyleColor(lab != null ? LabInk(lab.Dim) : flat ? r.Look.Accent : Ink(spec.Sub, 0));
            m.Chip.style.color = new StyleColor(lab != null ? LabInk(LabOn(lab.Accent)) : flat ? r.Look.Bg : Ink(spec.Chip, 1));
            m.Chip.style.backgroundColor = new StyleColor(lab != null ? LabInk(lab.Accent) : flat ? r.Look.Accent : Ink(spec.Chip, 0));
            m.Club = i == 0 && ClubNumber > 0 ? ClubSuffix : "";
            m.Golden = i == 0 && ClubGold;
            if (m.Golden) m.Sub.style.color = new StyleColor(Pc(255, 211, 95));
            m.Line = line; m.Note = chip.Length > 0 ? "PK" : "";
            if (r.Pill) line = chip = "";
            m.Sub.text = line; m.Chip.text = chip; m.ShirtNo.text = no ?? "";
            SetScorerDisplay(m.Chip, chip.Length > 0);
            // no-plain-number-v1 (jacob 12-24, a goal scene: "저 앞 18은 머지"): the shirt number before the name read as a count of goals. It stays on the shirt.
        }

        // The photo, else his shirt with the number, else the crest of his club. Also called when a picture finishes loading.
        private void RefreshPairPictures()
        {
            var r = _pair;
            if (r?.Up != true) return;
            bool scorer = _scorerHomeRaw == _igHomeRaw && _scorerAwayRaw == _igAwayRaw;
            bool board = _ppHomeRaw == _igHomeRaw && _ppAwayRaw == _igAwayRaw && (_ppCrestDate ?? "") == (LiveMatch.MatchNow?.date ?? "");
            GoalCrests(out var home, out var away);
            foreach (var m in r.Men)
            {
                if (m.Who == null) continue;
                Texture2D face = null;
                if (scorer) TryLookupCachedScorerFace(m.FaceKey, m.Who, out face, theirs: m.Theirs);
                if (face == null && board && !m.Theirs) _ppMvpFaceTexMap.TryGetValue(PpRowFaceMapKey(m.Who, _ppBuiltFour), out face);
                bool shirt = face == null && !m.Theirs && m.No != null;
                bool his = (LiveMatch.MatchNow?.mineHome ?? LiveMatch.CardNow?.MineHome ?? true) != m.Theirs;
                BandImage(m.Photo, null, ref m.Shown, shirt ? null : face ?? (his ? home : away), face != null);
                SetScorerDisplay(m.Shirt, shirt);
                if (m.Ours == (face != null)) continue;
                m.Ours = face != null;
                LayoutPairPhoto(r, m);
            }
        }

        // ---- layout: 1280-wide scene units ----

        private void LayoutGoalPair(PairRow r)
        {
            if (r.Pill) { LayoutSheetRow(r); return; }
            SetScorerDisplay(r.Ground.Box, false); SetScorerDisplay(r.Split.Box, false);
            foreach (var man in r.Men) man.Sub.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleLeft);   // the sheet's row had put it to the right: after a goal against, our own goal kept that (jacob 12-26)
            var v = _igBand; var spec = r.Art?.Row;
            bool flat = spec == null;
            float w = v.Width, h = v.Height, plate = flat ? w / PairWide : v.Lab.U, u = r.U = plate * PairSize, gap = flat ? 12f : spec.Gap;
            float x = (flat ? -PairLeft : -FxLeft) + 640f * (1f - PairSize) /* both shrink towards the plate's middle */, y = flat ? h / u + 10f : spec.Y - FxTop;
            // At the bottom of the screen the row goes over the plate.
            if (r.Over = PairOver(r)) y = flat ? -PairCell * PairSize - 10f : 358f - y - PairCell * PairSize;
            BandRect(r.Root, x * plate, y * plate, 1280f * u, PairCell * u);
            BandRect(r.Stage.Box, 0, 0, 1280f * u, PairCell * u);
            for (int i = 0; i < 2; i++)
            {
                var m = r.Men[i]; bool main = i == 0;
                m.W = main ? PairMain : PairWide - PairMain - gap;
                m.X = main ? PairLeft : r.HelperOnly ? 640f - m.W / 2f : PairLeft + PairMain + gap;
                BandRect(m.Part.Box, m.X * u, 0, m.W * u, PairCell * u);
                if (m.Who == null) continue;
                if (flat)
                {
                    var look = r.Look; var ground = look.Bg; ground.a = 1f;
                    BandRect(m.Base, 0, 0, m.W * u, PairCell * u);
                    m.Base.style.backgroundColor = new StyleColor(ground);
                    Round(m.Base, look.Radius);
                    BandRect(m.Edge, 0, PairCell * (main ? .12f : .2f) * u, (main ? 10f : 6f) * u, PairCell * (main ? .76f : .6f) * u);
                    m.Edge.style.backgroundColor = new StyleColor(main ? look.Accent : look.Assist);
                }
                else
                {
                    var art = r.Art.RowPlate(i, r.PlateKind);
                    BandRect(m.Plate, art.X * u, art.Y * u, art.W * u, art.H * u);
                }
                SetScorerDisplay(m.Base, flat); SetScorerDisplay(m.Plate, !flat);
                SetScorerDisplay(m.Edge, flat);
                LayoutPairPhoto(r, m);
                float tx = flat ? main ? 156f : 132f : spec.Text[i], room = m.W - tx - 26f;
                string shown = PairName(m.Who, room, main ? 51.4f : 34.3f, main ? 38f : 27f, out float size);   // pair-name-v1 (jacob 12-23 17:51 KST "이름40퍼는 줄여도될듯"): with PairSize and GoalFit a name is 60 % of what it was
                m.Name.enableRichText = false;
                PairText(m.Name, shown, tx, main ? 45f : 49f, room, size, u);
                float line = main ? 37f : 31f, em = BandEm(m.Sub.text) * 1.15f /* pair-fit-v1 (PC 12-23 "시즌 25호…"): FM's letters are wider than the estimate */, chip = m.Chip.text.Length > 0 ? BandEm(m.Chip.text) * 27f + 24f : 0f;
                if (main && m.Club.Length > 0)
                {
                    // The PK chip is anchored to the end of the existing line. Leave it alone.
                    string tail = m.Line.Length == 0 ? m.Club : " · " + m.Club;
                    float need = BandEm(m.Line) * line + BandEm(tail) * 26f;
                    if (chip <= 0f && need * 1.15f <= room && 26f * u * PpPanelScale() >= 13f)
                    {
                        m.Sub.enableRichText = true;
                        m.Sub.text = PanelText.Escape(m.Line) + FormattableString.Invariant($"<size={26f * u:0.##}>") + tail + "</size>";
                        em = 1.15f * need / line;
                    }
                    else { m.Sub.text = m.Line; em = BandEm(m.Line) * 1.15f; }
                }
                float wide = Mathf.Min(room - (chip > 0f ? chip + 16f : 0f), em * line);
                PairText(m.Sub, m.Sub.text, tx, main ? 93f : 92f, chip > 0f ? wide + 12f : room, Mathf.Min(line, wide / em), u);
                if (chip <= 0f) continue;
                BandRect(m.Chip, (tx + wide + 16f) * u, 73f * u, chip * u, 40f * u);
                m.Chip.style.fontSize = 27f * u; Round(m.Chip, 6f * u);
            }
        }

        // The row of the free sheet: face, name and minute on the left, the season's count large on the right. A slanted line parts the two men;
        // a scorer alone has his count right behind the name, so it does not stand a whole row away.
        private void LayoutSheetRow(PairRow r)
        {
            var g = _igBand.Lab; float u = r.U = g.U;
            r.Over = PairOver(r);
            float extra = g.More, sheet = SheetWide + extra, cut = RowCut + extra * .5f;   // long-goal-v1: the row is as wide as the sheet
            BandRect(r.Root, (SheetLeft - extra * .5f) * u, (r.Over ? LabTop - RowHigh : LabTop + LabHigh) * u, sheet * u, RowHigh * u);
            BandRect(r.Stage.Box, 0, 0, sheet * u, RowHigh * u);
            BandRect(r.Ground.Box, 0, 0, sheet * u, RowHigh * u);
            var ground = r.Ground.Box.style; ground.backgroundColor = new StyleColor(LabInk(g.Look.Main));
            StyleLength round = new StyleLength(SheetRound * u), none = new StyleLength(0f);
            ground.borderTopLeftRadius = ground.borderTopRightRadius = r.Over ? round : none;
            ground.borderBottomLeftRadius = ground.borderBottomRightRadius = r.Over ? none : round;
            BandRect(r.Split.Box, (cut - 1.25f) * u, 14f * u, 2.5f * u, (RowHigh - 28f) * u);
            r.Split.Box.style.backgroundColor = new StyleColor(LabInk(g.Look.Text, .22f));
            bool both = r.Men[1].Who != null;
            SetScorerDisplay(r.Ground.Box, true); SetScorerDisplay(r.Split.Box, both);
            string Ink(int rgb) => "<color=#" + rgb.ToString("x6") + ">";
            string Size(float size) => FormattableString.Invariant($"<size={size * u:0.##}>");
            for (int i = 0; i < 2; i++)
            {
                var m = r.Men[i]; bool main = i == 0;
                m.X = main ? 20f : cut + 35f; m.W = !main ? 536f + extra * .5f : both ? 530f + extra * .5f : sheet - 40f;
                BandRect(m.Part.Box, m.X * u, 0, m.W * u, RowHigh * u);
                if (m.Who == null) continue;
                SetScorerDisplay(m.Base, false); SetScorerDisplay(m.Plate, false); SetScorerDisplay(m.Edge, false);
                LayoutPairPhoto(r, m);
                m.Name.enableRichText = m.Sub.enableRichText = true;
                var (count, unit) = GoalCount.Split(m.Line);
                string FigureInk(int rgb) => Ink(m.Golden ? 0xffd35f : rgb);
                string figure = count.Length == 0 ? Size(26f) + FigureInk(g.Look.Dim) + PanelText.Escape(unit) + "</color></size>"
                    : Size(46f) + FigureInk(main && !m.Theirs ? g.Look.Accent : g.Look.Text) + count + "</color></size>" + Size(22f) + FigureInk(g.Look.Dim) + " " + unit + "</color></size>";
                float wide = count.Length == 0 ? BandEm(unit) * 27f : BandEm(count) * 48f + BandEm(unit) * 24f + 8f;
                bool alone = main && !both;
                float room = m.W - RowText - wide - 18f, more = 0f, size = 0f; string name = "", after = "";
                // A long name comes before what stands behind it: the penalty mark goes first, then the minute.
                for (int keep = 2; keep >= 0 && size < 28f; keep--)
                {
                    after = ""; more = 0f;
                    void Behind(string text, int ink) { after += "  " + Size(24f) + Ink(ink) + PanelText.Escape(text) + "</color></size>"; more += BandEm(text) * 25f + 22f; }
                    if (keep > 0 && !string.IsNullOrEmpty(m.Min)) Behind(m.Min, g.Look.Dim);
                    if (keep > 1 && !string.IsNullOrEmpty(m.Note)) Behind(m.Note, g.Look.Accent);
                    name = PairName(m.Who, room - more, 35f, 28f, out size);
                }
                // Reuse the sheet's otherwise hidden chip in genuinely free space. Keep every
                // existing name, minute, season count, divider and plate rectangle unchanged.
                if (main && m.Club.Length > 0)
                {
                    float edge = RowText + BandEm(name) * size + more;
                    float extraWidth = BandEm(m.Club) * 20.5f;
                    float x = alone ? edge + 26f + wide + 12f : m.W - wide - extraWidth - 12f;
                    bool fits = x >= edge + 12f && x + extraWidth <= m.W - 8f && 18.5f * u * PpPanelScale() >= 13f;
                    SetScorerDisplay(m.Chip, fits);
                    if (fits)
                    {
                        m.Chip.style.backgroundColor = new StyleColor(Color.clear);
                        m.Chip.style.color = new StyleColor(LabInk(m.Golden ? 0xffd35f : g.Look.Dim));
                        PairText(m.Chip, m.Club, x, RowHigh * .5f, extraWidth, 18.5f, u);
                    }
                }
                m.Sub.style.unityTextAlign = new StyleEnum<TextAnchor>(alone ? TextAnchor.MiddleLeft : TextAnchor.MiddleRight);
                PairText(m.Name, PanelText.Escape(name) + after, RowText, RowHigh * .5f, room, size, u);
                PairText(m.Sub, figure, alone ? RowText + BandEm(name) * size + more + 26f : m.W - wide - 40f, RowHigh * .5f, wide + 40f, 34f, u);
            }
            ShapeSheet(g); PlaceLabLine(g);
        }

        // No room below the plate: measured against the screen, since a moved scene's holder is only as tall as the scene.
        private bool PairOver(PairRow r)
        {
            r.Looked = Environment.TickCount;
            var v = _igBand; var spec = r.Art?.Row; bool flat = spec == null;
            float u = flat && !r.Pill ? v.Width / PairWide : v.Lab.U, y = r.Pill ? LabTop + LabHigh : flat ? v.Height / u + 10f : spec.Y - FxTop;
            var card = _igCard.worldBound;
            return card.height > 1f && card.y + (y + (r.Pill ? RowHigh : PairCell * PairSize)) * u * card.height / v.Height > Screen.height / PpPanelScale() + 1f;
        }

        private void LayoutPairPhoto(PairRow r, PairMan m)
        {
            int i = ReferenceEquals(m, r.Men[0]) ? 0 : 1; float u = r.U; var spec = r.Art?.Row;
            float d = r.Pill ? RowFace : i == 0 ? 106f : 90f;
            float[] box = spec?.Hole[i] ?? (r.Pill ? new[] { 0f, (RowHigh - d) / 2f, d, d } : new[] { i == 0 ? 28f : 22f, (PairCell - d) / 2f, d, d });
            float bw = box[2] * u, bh = box[3] * u;
            BandRect(m.Back, box[0] * u, box[1] * u, bw, bh);
            m.Back.style.backgroundColor = new StyleColor(Pc(223, 228, 236));
            Round(m.Back, r.Pill ? bh / 2f : spec == null ? r.Look.Radius : spec.Round ? bh / 2f : 0f);
            if (m.Ours) BandRect(m.Photo, 0, 0, bw, bh);                           // a face fills the opening
            else { float c = bh * .78f; BandRect(m.Photo, (bw - c) / 2f, (bh - c) / 2f, c, c); }
            if (spec == null)   // flat cells: the number on the club's colour
            {
                BandRect(m.Shirt, 0, 0, bw, bh); BandRect(m.ShirtNo, 0, 0, bw, bh);
                m.Shirt.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                m.Shirt.style.backgroundColor = new StyleColor(r.Club);
                m.ShirtNo.style.fontSize = bh * .46f;
                return;
            }
            m.Shirt.style.backgroundColor = new StyleColor(Color.clear);
            float s = bh * .94f;
            BandRect(m.Shirt, (bw - s) / 2f, (bh - s * .82f) / 2f + bh * .02f, s, s * .82f);
            BandRect(m.ShirtNo, 0, s * .18f, s, s * .4f);
            m.ShirtNo.style.fontSize = s * (m.No?.Length > 2 ? .24f : .32f);
        }

        private static void PairText(Label label, string text, float x, float middle, float w, float size, float u)
        {
            if (label.text != text) label.text = text;
            label.style.overflow = new StyleEnum<Overflow>(Overflow.Visible);   // FM puts "…" only into a label that clips; the plate has room past the estimate at every size
            BandRect(label, x * u, (middle - size * .75f) * u, w * u, size * 1.5f * u);
            label.style.fontSize = size * u;
        }

        // The whole name if it fits, then the first name as an initial, then the surname, then smaller letters.
        private static string PairName(string name, float room, float best, float least, out float size)
        {
            name = NoEmoji(name);
            int cut = name.IndexOf(' ');
            if (BandEm(name) * least > room && cut > 1) name = name[0] + ". " + name[(cut + 1)..].TrimStart();
            if (BandEm(name) * least > room) name = LastPersonToken(name);
            size = Mathf.Min(best, room / BandEm(name));
            return name;
        }

        // ---- motion ----

        private void AnimateGoalPair(PairRow r, DateTime now, float left)
        {
            float leave = Mathf.Clamp01(r.Pill ? (left - LabLeave * .55f) / (LabLeave * .45f) : left / .2f);   // the row goes up first, then the sheet closes
            if (r.Settled && leave >= 1f) return;
            r.Stage.Pose(0, r.Pill ? (1f - leave) * (1f - leave) * (r.Over ? 1f : -1f) * RowHigh * r.U : 0f, r.Pill ? leave > 0f ? 1f : 0f : leave);
            if (r.Settled) return;
            float u = r.U;
            float In(DateTime at, float length) { float p = 1f - Mathf.Clamp01((float)(now - at).TotalSeconds / length); return 1f - p * p * p; }
            float main = In(r.In, .32f), help = r.Men[1].Who == null ? 0f : In(r.HelperIn, .32f);
            if (r.Pill)
            {
                float down = In(r.In, .38f), him = In(r.In.AddSeconds(.15), .32f), her = r.Men[1].Who == null ? 0f : In(r.HelperIn.AddSeconds(.15), .32f);
                r.Ground.Pose(0, (1f - down) * (r.Over ? 1f : -1f) * RowHigh * u, down > 0f ? 1f : 0f);
                r.Men[0].Part.Pose(0, (1f - him) * 16f * u, him);
                r.Men[1].Part.Pose(0, (1f - her) * 16f * u, her);
                r.Split.Pose(0, 0, her, 1f, 29f);
                r.Settled = down >= 1f && him >= 1f && (r.Men[1].Who == null || her >= 1f);
                return;
            }
            // Alone the scorer stands in the middle. With an assister he is on the left, at once or by sliding there.
            bool together = (r.HelperIn - r.In).TotalSeconds < .3;
            float over = r.Men[1].Who == null ? 1f : together ? 0f : 1f - In(r.HelperIn.AddSeconds(-.12), .3f), middle = 640f - r.Men[0].W / 2f - r.Men[0].X, deep = 28f;
            r.Men[0].Part.Pose(over * middle * u, (1f - main) * deep * u, main);
            r.Men[1].Part.Pose((1f - help) * 24f * u, together ? (1f - help) * deep * u : 0f, help);
            r.Settled = main >= 1f && (r.Men[1].Who == null || help >= 1f && over <= 0f);
        }
    }
}
