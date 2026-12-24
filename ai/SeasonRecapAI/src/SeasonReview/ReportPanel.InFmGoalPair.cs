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
        private const float PillHigh = 107f, PillGap = 15f, PillLeast = 300f, PillMost = 710f, PillRoom = 1440f;   // goal-base-v1: the free plate's two equal cells
        private const float PairSize = .7f;   // pair-small-v1 (jacob 12-23 17:16 KST "저 네모들 좀더 작게", "30퍼까지도 괜찮을듯"): the two cells beside the plate's own size

        private sealed class PairMan
        {
            internal LabPart Part, Number;
            internal VisualElement Base, Back, Photo, Shirt, Plate, Edge;
            internal Label ShirtNo, Figure, Name, Sub, Chip;
            internal Texture2D PlateArt, NumberArt, Shown;
            internal string Who, FaceKey, No, NumberFor;
            internal bool Theirs, Ours;
            internal float X, W, NumberW, NumberH;   // units
        }

        private sealed class PairRow
        {
            internal VisualElement Root; internal LabPart Stage;
            internal readonly PairMan[] Men = new PairMan[2];
            internal string Style;                 // "row-<scene>", "pill" under the free plate, or "" for the flat cells of the other bands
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

        // True only while the names really are on screen, so FM's own caption stays whenever ours could not come.
        internal bool GoalPeopleShowing => _pair?.Up == true ||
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
            foreach (var man in r.Men) { if (man == null) continue; DropBandTexture(ref man.PlateArt); DropBandTexture(ref man.NumberArt); man.NumberFor = null; }
            DropBandTexture(ref r.ShirtArt);
            r.PlateKind = r.PlateClub = -1; r.Art = null; r.Loading = null; r.Broken = false;
        }

        private void HideGoalPair()
        {
            var r = _pair;
            if (r == null || !r.Up && r.Bound < 0) return;
            r.Up = false; r.Bound = -1; r.Goal = -1;
            SetScorerDisplay(r.Root, false);
        }

        // After the plate's own frame. Costs a few comparisons while nothing changes.
        private void TickGoalPair(DateTime now)
        {
            var g = _goalPair; var v = _igBand;
            if (v == null) return;
            bool plate = _igMode is IgMode.Band or IgMode.Moment or IgMode.Check && _igBind is GoalBind.None or GoalBind.Refresh && !v.Folded;
            if (!plate || g?.Scorer?.Name is not { Length: > 0 }) { HideGoalPair(); return; }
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
                float start = _igMode == IgMode.Check ? scene ? 1.2f : .5f : _igMode != IgMode.Moment ? lab ? 1.2f : .7f : scene ? 1.6f : LabPre(v.Lab.Kind) + 1.2f;
                if (age < start || total - age < .8f && !r.Up) return;               // a name in the last moment stays away
                if (r.Goal != LabGoalKey) { HideGoalPair(); r.Goal = LabGoalKey; }
                if (r.Bound != _goalPairSerial) BindGoalPair(r, g, now, letters);
                else if ((_gtUp || _mvGoal.Placing) && unchecked(Environment.TickCount - r.Looked) > 120 && PairOver(r) != r.Over) LayoutGoalPair(r);   // it changes sides while the scene is pulled down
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
            if (_clip) r.Root.style.overflow = r.Pill ? _hidden : new StyleEnum<Overflow>(Overflow.Visible);   // the free cells drop out from under the plate
            if (style.Length > 0 && !r.Pill) r.Loading = Task.Run(() => GoalFxArt.Load(style));   // System only on this worker
        }

        private void MakeGoalPair(PairRow r)
        {
            r.Root = BandBox(_igCard);
            r.Stage = LabBox(r.Root);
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
                m.Number = LabBox(m.Part.Box);
                m.Figure = BandLabel(m.Part.Box, Color.white, TextAnchor.MiddleLeft);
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
            var helper = own || string.IsNullOrWhiteSpace(g.Assist?.Name) ? null : g.Assist;
            FillPairMan(r, 1, helper, g.Theirs, kind, club, helper == null ? "" : VarOn ? SceneWords.Say("판정을 기다려요") : SceneWords.Season(false, helper.SeasonAssists), "");
            r.Bound = _goalPairSerial; r.Settled = false; r.Up = true;
            if (first) { r.In = now; r.HelperIn = now.AddSeconds(letters ? 0 : r.Pill ? .18 : .2); }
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
                r.Men[i].NumberFor = null;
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
            m.Figure.style.color = new StyleColor(lab != null ? LabInk(lab.Accent) : Color.white);
            SetScorerDisplay(m.Figure, lab != null && i == 0 && no != null);
            m.Name.style.color = new StyleColor(lab != null ? LabInk(lab.Text) : flat ? r.Look.Text : Ink(spec.Name, 0));
            m.Sub.style.color = new StyleColor(lab != null ? LabInk(lab.Sub) : flat ? r.Look.Accent : Ink(spec.Sub, 0));
            m.Chip.style.color = new StyleColor(lab != null ? LabInk(LabOn(lab.Accent)) : flat ? r.Look.Bg : Ink(spec.Chip, 1));
            m.Chip.style.backgroundColor = new StyleColor(lab != null ? LabInk(lab.Accent) : flat ? r.Look.Accent : Ink(spec.Chip, 0));
            m.Sub.text = line; m.Chip.text = chip; m.ShirtNo.text = no ?? "";
            SetScorerDisplay(m.Chip, chip.Length > 0);
            // The figure beside the scorer's name, in the scene's own numerals.
            string figure = i == 0 && !flat && no != null ? no : null;
            if (figure != m.NumberFor)
            {
                DropBandTexture(ref m.NumberArt); m.NumberW = 0f; m.NumberFor = figure;
                if (figure != null && r.Art.RowNumber(figure, 40f, kind, club, Mathf.Clamp(PpPanelScale(), .8f, 1.6f), true) is { } a && BakeLabPixels(a.W, a.H, a.Rgba) is { } art)
                {
                    m.NumberArt = art; m.NumberW = a.Uw; m.NumberH = a.Uh;
                    SetPicture(m.Number.Box, art);
                }
            }
            SetScorerDisplay(m.Number.Box, m.NumberArt != null);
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
            if (r.Pill) { LayoutPills(r); return; }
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
                float tx = flat ? main ? 156f : 132f : spec.Text[i], room = m.W - tx - 26f, at = tx;
                if (m.NumberW > 0f)
                {
                    BandRect(m.Number.Box, tx * u, (64f - 21f - m.NumberH / 2f) * u, m.NumberW * u, m.NumberH * u);
                    at += m.NumberW + 14f;
                }
                string shown = PairName(m.Who, flat && main && m.No != null ? room - (BandEm(m.No) + .34f) * 44f : room - (at - tx), main ? 51.4f : 34.3f, main ? 38f : 27f, out float size);   // pair-name-v1 (jacob 12-23 17:51 KST "이름40퍼는 줄여도될듯"): with PairSize and GoalFit a name is 60 % of what it was
                if (flat && main && m.No != null) { shown = m.No + " " + shown; size = Mathf.Min(size, room / BandEm(shown)); }
                PairText(m.Name, shown, at, main ? 45f : 49f, room - (at - tx), size, u);
                float line = main ? 37f : 31f, em = BandEm(m.Sub.text) * 1.15f /* pair-fit-v1 (PC 12-23 "시즌 25호…"): FM's letters are wider than the estimate */, chip = m.Chip.text.Length > 0 ? BandEm(m.Chip.text) * 27f + 24f : 0f;
                float wide = Mathf.Min(room - (chip > 0f ? chip + 16f : 0f), em * line);
                PairText(m.Sub, m.Sub.text, tx, main ? 93f : 92f, chip > 0f ? wide + 12f : room, Mathf.Min(line, wide / em), u);
                if (chip <= 0f) continue;
                BandRect(m.Chip, (tx + wide + 16f) * u, 73f * u, chip * u, 40f * u);
                m.Chip.style.fontSize = 27f * u; Round(m.Chip, 6f * u);
            }
        }

        // Under the free plate: two cells of one width that meet in the exact middle, as wide as the longer name needs. One alone stands in the middle.
        private void LayoutPills(PairRow r)
        {
            var g = _igBand.Lab; float plate = g.U, u = r.U = plate * PairSize;
            r.Over = PairOver(r);
            float y = r.Over ? LabTop - LabGap - PillHigh * PairSize - (LabHasLine(g) ? 46f : 0f) : LabTop + LabHigh + LabGap;
            BandRect(r.Root, (LabBoxW - PillRoom * PairSize) * .5f * plate, y * plate, PillRoom * u, PillHigh * u);
            BandRect(r.Stage.Box, 0, 0, PillRoom * u, PillHigh * u);
            const float text = 122f, end = 40f, mid = PillRoom * .5f;
            float wide = PillLeast;
            foreach (var m in r.Men)
            {
                if (m.Who == null) continue;
                bool main = ReferenceEquals(m, r.Men[0]);
                float no = main && m.No != null ? BandEm(m.No) * 44f + 14f : 0f, chip = m.Chip.text.Length > 0 ? BandEm(m.Chip.text) * 27f + 38f : 0f;
                wide = Mathf.Max(wide, text + end + Mathf.Max(no + BandEm(NoEmoji(m.Who)) * (main ? 44f : 38f), BandEm(m.Sub.text) * 28f * 1.15f + chip));
            }
            wide = Mathf.Min(wide, PillMost);
            bool both = r.Men[1].Who != null;
            for (int i = 0; i < 2; i++)
            {
                var m = r.Men[i]; bool main = i == 0;
                m.W = wide; m.X = !both ? mid - wide * .5f : main ? mid - PillGap * .5f - wide : mid + PillGap * .5f;
                BandRect(m.Part.Box, m.X * u, 0, wide * u, PillHigh * u);
                if (m.Who == null) continue;
                BandRect(m.Base, 0, 0, wide * u, PillHigh * u);
                m.Base.style.backgroundColor = new StyleColor(LabInk(main ? g.Look.Main : g.Look.Deep));
                Round(m.Base, PillHigh * .5f * u);
                SetScorerDisplay(m.Base, true); SetScorerDisplay(m.Plate, false); SetScorerDisplay(m.Edge, false); SetScorerDisplay(m.Number.Box, false);
                LayoutPairPhoto(r, m);
                float room = wide - text - end, at = text;
                if (main && m.No != null)
                {
                    float no = BandEm(m.No) * 44f;
                    PairText(m.Figure, m.No, at, 35f, no + 10f, 44f, u);   // pill-gap-v1 (PC 12-23): FM draws the letters taller than the preview, name and line touched
                    at += no + 14f;
                }
                string shown = PairName(m.Who, room - (at - text), main ? 44f : 38f, main ? 34f : 31f, out float size);
                PairText(m.Name, shown, at, 35f, room - (at - text), size, u);
                float line = 28f, em = BandEm(m.Sub.text) * 1.15f, chip = m.Chip.text.Length > 0 ? BandEm(m.Chip.text) * 27f + 24f : 0f;
                float free = room - (chip > 0f ? chip + 14f : 0f), sub = Mathf.Min(free, em * line);
                PairText(m.Sub, m.Sub.text, text, 80f, free, Mathf.Min(line, free / em), u);
                if (chip <= 0f) continue;
                BandRect(m.Chip, (text + sub + 14f) * u, 64f * u, chip * u, 33f * u);
                m.Chip.style.fontSize = 24f * u; Round(m.Chip, 9f * u);
            }
        }

        // No room below the plate: measured against the screen, since a moved scene's holder is only as tall as the scene.
        private bool PairOver(PairRow r)
        {
            r.Looked = Environment.TickCount;
            var v = _igBand; var spec = r.Art?.Row; bool flat = spec == null;
            float u = flat && !r.Pill ? v.Width / PairWide : v.Lab.U, y = r.Pill ? LabTop + LabHigh + LabGap : flat ? v.Height / u + 10f : spec.Y - FxTop;
            var card = _igCard.worldBound;
            return card.height > 1f && card.y + (y + (r.Pill ? PillHigh : PairCell) * PairSize) * u * card.height / v.Height > Screen.height / PpPanelScale() + 1f;
        }

        private void LayoutPairPhoto(PairRow r, PairMan m)
        {
            int i = ReferenceEquals(m, r.Men[0]) ? 0 : 1; float u = r.U; var spec = r.Art?.Row;
            float d = r.Pill ? 97f : i == 0 ? 106f : 90f;
            float[] box = spec?.Hole[i] ?? (r.Pill ? new[] { 5f, 5f, d, d } : new[] { i == 0 ? 28f : 22f, (PairCell - d) / 2f, d, d });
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
            float leave = Mathf.Clamp01(r.Pill ? (left - LabLeave * .55f) / (LabLeave * .45f) : left / .2f);   // the free cells go up first, then the plate closes
            if (r.Settled && leave >= 1f) return;
            r.Stage.Pose(0, r.Pill ? (1f - leave) * (1f - leave) * (r.Over ? 1f : -1f) * PillHigh * r.U : 0f, r.Pill ? leave > 0f ? 1f : 0f : leave);
            if (r.Settled) return;
            float u = r.U;
            float In(DateTime at, float length) { float p = 1f - Mathf.Clamp01((float)(now - at).TotalSeconds / length); return 1f - p * p * p; }
            float main = In(r.In, .32f), help = r.Men[1].Who == null ? 0f : In(r.HelperIn, .32f);
            // Alone the scorer stands in the middle. With an assister he is on the left, at once or by sliding there.
            bool together = (r.HelperIn - r.In).TotalSeconds < .3;
            float over = r.Men[1].Who == null ? 1f : together ? 0f : 1f - In(r.HelperIn.AddSeconds(-.12), .3f), middle = (r.Pill ? PillRoom / 2f : 640f) - r.Men[0].W / 2f - r.Men[0].X, deep = r.Pill ? r.Over ? PillHigh : -PillHigh : 28f;
            r.Men[0].Part.Pose(over * middle * u, (1f - main) * deep * u, r.Pill ? main > 0f ? 1f : 0f : main);
            r.Men[1].Part.Pose(r.Pill ? 0f : (1f - help) * 24f * u, together || r.Pill ? (1f - help) * deep * u : 0f, r.Pill ? help > 0f ? 1f : 0f : help);
            r.Settled = main >= 1f && (r.Men[1].Who == null || help >= 1f && over <= 0f);
        }
    }
}
