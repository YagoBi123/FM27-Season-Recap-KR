using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // scorer-fm-v1 (jacob 12-23 '골카드나 세세한 에니메이션 잘 넣어줘'): the scorer card of the web, drawn inside FM. BoardArt.Scorer paints and times
    // it on a worker; this file puts the pictures on the existing scorer window, which keeps its place, size grip, fold, close and lifetime.
    // The overlay themes wear it too (BoardArt.KitFor). The older card stays below for the other worn looks, for a goal the page has told nothing about yet, and when anything here fails.
    internal sealed partial class ReportPanel
    {
        private sealed class GoalArt
        {
            internal string Story, Who, SideFor; internal BoardArt.Kit Kit = GoalKit;
            internal BoardArt.Scorer Card; internal BoardArt.Layer[] Layers = Array.Empty<BoardArt.Layer>(); internal BoardArt.Part[] Parts;
            internal readonly List<(string Id, LabPart Pose, Texture2D Tex)> Shown = new();
            internal LabPart Side; internal Texture2D SideTex, BallTex, ManTex;
            internal Task<GoalMade> Job; internal GoalMade Laid; internal Task<(string Story, BoardArt.Picture Picture)> SideJob;
            internal DateTime Asked, SideAt; internal float Scale, Ends, LaidW, LaidH; internal bool Wanted, HasPhoto;
        }
        private sealed class GoalMade
        {
            internal string Story; internal float Scale; internal BoardArt.Scorer Card; internal BoardArt.Layer[] Layers; internal BoardArt.Part[] Parts;
            internal Dictionary<string, BoardArt.Picture> Sheets; internal BoardArt.Picture Ball, Man;
            internal readonly List<Texture2D> Tex = new(); internal readonly Dictionary<string, Texture2D> Strips = new(); internal Texture2D BallTex, ManTex;   // on the card's side already, a few a frame
        }

        private ArtBoard _artGoal;      // the moving parts, badges and strips: the same machinery as the board
        private GoalArt _goalArt;
        private string _goalArtBroken;
        private static readonly BoardArt.Kit GoalKit = new();
        /// <summary>The colours of the look that is worn: the lab ones, or a theme's. Null = that look has the older card.</summary>
        private BoardArt.Kit GoalKitNow()
        {
            if (PieceStock("scorer")) return !FamilyLook("scorer").Light && string.IsNullOrEmpty(R3Style("scorer")) ? GoalKit : null;
            var look = PieceLook("scorer"); return look.Concept ? BoardArt.KitFor(look.Id, ClothOf(look)) : null;
        }

        /// <summary>The new card is on, or a few frames from being on: the older one must not flash first.</summary>
        private bool GoalArtOn => _goalArt?.Wanted == true && _artGoal != null;
        private bool GoalArtReady => _goalArtBroken == null && GoalKitNow() != null;
        private bool GoalArtFor(FjData fj) => fj?.Story != null && GoalArtReady;
        /// <summary>scorer-whole-v1: a goal the page has told nothing about, or told before its last count, gets the same card from what the game knows.</summary>
        private FjData GoalArtStory(FjData fj, FjCard sent, FjCard shown)
        {
            if (OurOwnGoal)   // own-name-v1: nothing of it counts as a goal of his, so the card says only what happened
                return !GoalArtReady ? fj : new FjData { Who = _scorerActiveName }.WithStory(FjStoryKit.OwnGoal(shown.Score, _scorerActiveName, ScorerShirt(_scorerActiveName, theirs: true)));
            if (!GoalArtReady || _fjView?.Model == null || fj?.Story != null && (ReferenceEquals(sent, shown) || sent == null)) return fj;
            string own = FjStoryKit.Own(_fjView.Model, shown.Score, _scorerActiveFaceKey, shown.Ast?.Name, ShowScorerSeason() ? FjSeasonCount(shown, fj) : null, fj?.Sea?.Apps);
            return (fj ?? new FjData { Who = _scorerActiveName }).WithStory(own);
        }

        // The first card of a session cost one frame of 34 ms (PC 12-23), the next ones 3: everything it runs for the first time runs here, a step a
        // frame, when the overlays are built and nothing is happening yet.
        private IEnumerable<(string Piece, string Op)> WarmGoalArt()
        {
            if (_goalArtBroken != null || GoalKitNow() == null) yield break;
            ArtLetters(); yield return ("scorer", "ArtLetters");
            foreach (string name in new[] { nameof(ShowGoalArt), nameof(LayTextures), nameof(AnimateGoalArt), nameof(PumpGoalSide), nameof(PumpArtFaces), nameof(PumpArtOwn), nameof(PumpArtCrests), nameof(DressParts), nameof(TickPane), nameof(PutPane), nameof(PlacePane), nameof(LayPane) })
            {
                try { if (typeof(ReportPanel).GetMethod(name, System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.NonPublic) is { } way) System.Runtime.CompilerServices.RuntimeHelpers.PrepareMethod(way.MethodHandle); } catch (Exception) { }
                yield return ("scorer", "Warm" + name);
            }
            try { MakeGoalArt(); } catch (Exception e) { FailGoalArt(e.GetBaseException().Message); yield break; }
            yield return ("scorer", "WarmMake");
            for (int turn = 0; turn < 4 && _artGoal != null; turn++)
            {
                try
                {
                    var a = _artGoal; if (a.On || _goalArt.Wanted) yield break;
                    if (turn < 3) for (int i = 0; i < 8; i++) { var one = new ArtPart { Pose = LabBox(a.Root.Box) }; a.Parts.Add(one); DeskShow(one.Pose.Box, false); }
                    else { var tex = ArtTexture(new BoardArt.Picture { W = 2, H = 2, Rgba = new byte[16] }); DropBandTexture(ref tex); }
                }
                catch (Exception e) { FailGoalArt(e.GetBaseException().Message); yield break; }
                yield return ("scorer", "WarmParts");
            }
        }

        private void MakeGoalArt()
        {
            if (_artGoal != null || _scorerCard == null) return;
            var a = _artGoal = new ArtBoard(); a.Root = LabBox(_scorerCard); a.Root.Box.style.overflow = _hidden; a.Root.Box.SendToBack();
            a.Panel = LabBox(a.Root.Box); a.Crest = LabBox(a.Root.Box); a.Photo = LabBox(a.Root.Box); DeskShow(a.Photo.Box, false); DeskShow(a.Crest.Box, false);
            a.Loading = ArtLetters(); DeskShow(a.Root.Box, false);
            _goalArt = new GoalArt { Side = a.Panel };
        }

        // Called with every bind and enrichment of the released goal. The same goal told again only changes what is different.
        private void StartGoalArt(FjData fj, bool newGoal)
        {
            PaneStory(fj, newGoal);
            if (newGoal) StopGoalArt();
            if (!GoalArtFor(fj)) return;
            try
            {
                MakeGoalArt();
                var g = _goalArt; var kit = GoalKitNow();
                if (g.Kit != kit)
                {   // another look since the last goal: its own figures and colours, nothing of the old one is kept
                    StopGoalArt(); g.Kit = kit; _artGoal.Dressed = false; _artGoal.K = 0f;
                    if (_artGoal.Art != null) _artGoal.Art = _artGoal.Art.Faced(kit.Digits);
                    _artGoal.Set[(int)Shared.Ball] = _artGoal.Set[(int)Shared.Man] = null; DropBandTexture(ref g.BallTex); DropBandTexture(ref g.ManTex);
                }
                if (g.Wanted && g.Story == fj.Story) return;
                bool first = !g.Wanted;
                if (_artGoal.TheirBadge != OurOwnGoal) { _artGoal.TheirBadge = OurOwnGoal; PutArtCrest(_artGoal); }   // own-name-v1: in place of his photo, the badge of his club
                g.Story = fj.Story; g.Who = ScorerFaceKey(fj, _scorerActiveName); g.Wanted = true;
                if (first) { g.Asked = DateTime.UtcNow; DeskShow(_artGoal.Root.Box, false); UpdateR3Size(_fjView, true); }   // the older card is put away before it is seen
            }
            catch (Exception e) { FailGoalArt(e.GetBaseException().Message); }
        }

        private void StopGoalArt()
        {
            var g = _goalArt; if (g == null) return;
            g.Wanted = false; g.Story = null; g.Card = null; g.HasPhoto = false; g.SideAt = default;
            var a = _artGoal; a.On = a.Settled = false; DeskShow(a.Root.Box, false); DeskShow(a.Crest.Box, false);
            foreach (var part in a.Parts) { part.Id = null; DeskShow(part.Pose.Box, false); }
            a.Used = 0;
            DropLaid(g); ClearGoalLayers(g); DropBandTexture(ref g.SideTex); DropArtSheets(a, false);
        }

        private static void ClearGoalLayers(GoalArt g)
        {
            for (int i = 0; i < g.Shown.Count; i++) { var one = g.Shown[i]; one.Pose.Box.RemoveFromHierarchy(); var tex = one.Tex; DropBandTexture(ref tex); }
            g.Shown.Clear();
        }

        private void ReleaseGoalArt()
        {
            var a = _artGoal; var g = _goalArt; _artGoal = null; _goalArt = null;
            if (_artBoard == null && _voice == null) _artLetters = null;
            if (g != null) { DropLaid(g); ClearGoalLayers(g); DropBandTexture(ref g.SideTex); DropBandTexture(ref g.BallTex); DropBandTexture(ref g.ManTex); }
            if (a != null) { a.Set[(int)Shared.Ball] = a.Set[(int)Shared.Man] = null; FreeArt(a); }
        }

        private void FailGoalArt(string why)
        {
            _goalArtBroken = why;
            try { Plugin.L.LogWarning("[goal-art] off, the older scorer card stays: " + why); } catch (Exception) { }
            try { ReleaseGoalArt(); if (_fjView?.Mode != null) UpdateR3Size(_fjView, true); } catch (Exception) { }
        }

        private float GoalArtHeight => _goalArt?.Card?.H ?? 274f;

        private void LayGoalArt(float width, float height)
        {
            var a = _artGoal; float zoom = ArtZoom(a, _mvScorer), k = Mathf.Min(width / BoardArt.Scorer.W, height / GoalArtHeight) * zoom;
            _goalArt.LaidW = width; _goalArt.LaidH = height; a.Root.Fit(1f / zoom);
            BandRect(a.Root.Box, 0f, 0f, ArtPx(width * zoom), ArtPx(height * zoom)); Round(a.Root.Box, _goalArt.Kit.Round * k);
            if (Mathf.Abs(a.K - k) < .0005f) return;
            a.K = k; a.Dressed = false; a.Settled = false; PlaceGoalLayers();
        }

        private void PlaceGoalLayers()
        {
            var a = _artGoal; var g = _goalArt; float k = a.K;
            for (int i = 0; i < g.Shown.Count; i++) { var l = g.Layers[i]; BandRect(g.Shown[i].Pose.Box, l.X * k, l.Y * k, ArtPx(l.W * k), ArtPx(l.H * k)); }
            var kit = g.Kit; BandRect(a.Panel.Box, (kit.Shift > 0f ? 0f : BoardArt.Scorer.SideX) * k, 0f, ArtPx(BoardArt.Scorer.SideW * k), ArtPx(GoalArtHeight * k));
            BandRect(a.Crest.Box, kit.Badge * k, (GoalArtHeight / 2f - 13f - kit.BadgeW / 2f) * k, kit.BadgeW * k, kit.BadgeW * k);
        }

        // Every frame the scorer card is up. After the last part stands, only a late photo or a changed figure does anything here.
        private void TickGoalArt(DateTime now)
        {
            var a = _artGoal; var g = _goalArt;
            if (a == null || !g.Wanted || _fjView == null || _fjView.Compact) return;
            try
            {
                if (a.Art == null)
                {
                    if (!a.Loading.IsCompleted) { GoalArtLate(now); return; }
                    if (!a.Loading.IsCompletedSuccessfully) { FailGoalArt(a.Loading.Exception?.GetBaseException().Message ?? "no letters"); return; }
                    a.Art = a.Loading.Result.Faced(g.Kit.Digits); a.Loading = null;
                }
                if (a.K <= 0f) { UpdateR3Size(_fjView, true); if (a.K <= 0f) return; }
                float zoomed = a.Zoom; if (ArtZoom(a, _mvScorer) != zoomed) LayGoalArt(g.LaidW, g.LaidH);   // pulled at the corner
                float scale = Mathf.Clamp(a.K * PpPanelScale(), .7f, 2.2f), stale = _mvScorer.Placing ? .12f : .004f;
                if (g.Job != null && g.Job.IsCompleted)
                {
                    var job = g.Job; g.Job = null;
                    if (!job.IsCompletedSuccessfully) { FailGoalArt(job.Exception?.GetBaseException().Message ?? "painting stopped"); return; }
                    if (job.Result.Card == null) { g.Wanted = false; Plugin.L.LogInfo("[goal-art] this goal keeps the older card (a letter or picture it does not know)"); UpdateR3Size(_fjView, true); return; }
                    if (job.Result.Story == g.Story) { DropLaid(g); g.Laid = job.Result; }
                }
                if (g.Laid != null && LayTextures(g.Laid)) { var made = g.Laid; g.Laid = null; ShowGoalArt(made, now); }
                if (g.Job == null && g.Laid == null && (g.Card == null || g.Card.Stamp != g.Story || Mathf.Abs(g.Scale - scale) > stale)) AskGoalArt(scale);
                if (g.Card == null) { GoalArtLate(now); return; }
                PumpArtCrests(a, _fjView == null || !_fjView.AwaySide);
                PumpGoalSide(now);
                if (!a.Dressed) { a.Dressed = true; DressParts(a, g.Parts, (float)(now - a.ShownAt).TotalSeconds); g.Ends = BoardArt.Scorer.Ends(g.Layers, g.Parts); }
                PumpArtFaces(a); PumpArtOwn(a);
                AnimateGoalArt(now);
                if (a.Settled && !_mvScorer.Placing && Time.frameCount % 12 == 0) a.Root.Sit(a.Zoom);
            }
            catch (Exception e) { FailGoalArt(e.GetBaseException().Message); }
        }

        // A worker that takes longer than this means a busy PC: the older card takes this goal.
        private void GoalArtLate(DateTime now)
        {
            if ((now - _goalArt.Asked).TotalSeconds < 1.0) return;
            _goalArt.Wanted = false; UpdateR3Size(_fjView, true);
            Plugin.L.LogInfo("[goal-art] not ready in 1 s, the older card is shown");
        }

        private void AskGoalArt(float scale)
        {
            var a = _artGoal; var g = _goalArt; var art = a.Art; var kit = g.Kit; string story = g.Story; bool all = g.BallTex == null || Mathf.Abs(g.Scale - scale) > .004f;
            var have = all ? new HashSet<string>() : new HashSet<string>(a.Sheets.Keys);
            g.Job = Task.Run(() =>   // System only on this worker
            {
                var made = new GoalMade { Story = story, Scale = scale }; var card = BoardArt.Scorer.Read(story);
                if (card == null || !card.Can(art)) return made;
                made.Card = card; made.Layers = card.Layers(art, scale, kit).Concat(card.Words(art, scale, kit)).ToArray(); made.Parts = card.Parts(art, kit);
                made.Sheets = art.Sheets(made.Parts, scale, have);
                if (all) { made.Ball = BoardArt.Lay(BoardArt.Ball(scale)); made.Man = BoardArt.Lay(BoardArt.Man(scale, new BoardArt.Tone { Track = kit.Old, Soft = kit.Quiet })); }
                for (int i = 0; i < made.Layers.Length; i++) made.Layers[i].Picture = BoardArt.Lay(made.Layers[i].Picture);
                foreach (string key in made.Sheets.Keys.ToArray()) made.Sheets[key] = BoardArt.Lay(made.Sheets[key]);
                return made;
            });
        }

        // A few pictures a frame, at most about 3 ms: the card shows when the last one is there. True = all there.
        private bool LayTextures(GoalMade made)
        {
            long until = System.Diagnostics.Stopwatch.GetTimestamp() + System.Diagnostics.Stopwatch.Frequency * 3 / 1000;
            if (made.Ball.Rgba != null && made.BallTex == null) { made.BallTex = ArtTexture(made.Ball); made.ManTex = ArtTexture(made.Man); }
            foreach (var one in made.Sheets)
            {
                if (made.Strips.ContainsKey(one.Key)) continue;
                if (System.Diagnostics.Stopwatch.GetTimestamp() > until) return false;
                made.Strips[one.Key] = ArtTexture(one.Value);
            }
            while (made.Tex.Count < made.Layers.Length)
            {
                if (System.Diagnostics.Stopwatch.GetTimestamp() > until) return false;
                made.Tex.Add(ArtTexture(made.Layers[made.Tex.Count].Picture));
            }
            return true;
        }

        private static void DropLaid(GoalArt g)
        {
            var made = g.Laid; g.Laid = null; if (made == null) return;
            foreach (var one in made.Tex) { var tex = one; DropBandTexture(ref tex); }
            foreach (var one in made.Strips.Values) { var tex = one; DropBandTexture(ref tex); }
            DropBandTexture(ref made.BallTex); DropBandTexture(ref made.ManTex);
        }

        private void ShowGoalArt(GoalMade made, DateTime now)
        {
            var a = _artGoal; var g = _goalArt; bool fresh = !a.On; float was = g.Card?.H ?? 0f;
            var old = new List<(string, LabPart Pose, Texture2D Tex)>(g.Shown); g.Shown.Clear();
            g.Card = made.Card; g.Layers = made.Layers; g.Parts = made.Parts;
            if (made.Ball.Rgba != null)
            {
                DropArtSheets(a, false); DropBandTexture(ref g.BallTex); DropBandTexture(ref g.ManTex);
                a.Set[(int)Shared.Ball] = g.BallTex = made.BallTex; a.Set[(int)Shared.Man] = g.ManTex = made.ManTex;
                foreach (var part in a.Parts) part.Id = null;
                g.HasPhoto = false; if (g.SideTex != null) g.SideJob = null;
            }
            g.Scale = made.Scale;
            foreach (var one in made.Strips) if (!a.Sheets.TryAdd(one.Key, one.Value)) { var tex = one.Value; DropBandTexture(ref tex); }
            for (int i = 0; i < made.Layers.Length; i++)
            {
                var l = made.Layers[i]; var pose = LabBox(a.Root.Box); var tex = made.Tex[i]; SetPicture(pose.Box, tex); g.Shown.Add((l.Id, pose, tex));
                pose.Box.style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(Length.Percent(l.Pop ? 30f : 50f), Length.Percent(50f), 0f));
            }
            for (int i = 0; i < g.Layers.Length; i++) g.Layers[i].Picture = default;   // the pixels are on the card now
            foreach (var one in old) { one.Pose.Box.RemoveFromHierarchy(); var tex = one.Tex; DropBandTexture(ref tex); }
            // order: pictures, the slanted field, badge, then what moves
            a.Panel.Box.BringToFront(); a.Crest.Box.BringToFront(); foreach (var part in a.Parts) part.Pose.Box.BringToFront();
            a.Dressed = false; a.Settled = false;
            if (fresh)
            {
                a.On = true; a.ShownAt = now; g.SideAt = default;
                a.Panel.Pose(0f, 0f, 0f);
                DeskShow(a.Root.Box, true);
            }
            if (fresh || was != g.Card.H) UpdateR3Size(_fjView, true);
            PlaceGoalLayers();
        }

        private static string SideStamp(GoalArt g) => g.Who + "|" + g.Card.Number + (g.Kit.Own ? "|" + g.Card.Minute + "|" + g.Card.Now : "");

        // The slanted field: without his photo at once, with it as soon as it is decoded.
        private void PumpGoalSide(DateTime now)
        {
            var a = _artGoal; var g = _goalArt;
            if (g.SideJob?.IsCompleted == true)
            {
                var job = g.SideJob; g.SideJob = null;
                if (!job.IsCompletedSuccessfully) { FailGoalArt(job.Exception?.GetBaseException().Message ?? "side"); return; }
                if (job.Result.Story == SideStamp(g))
                {
                    g.SideFor = job.Result.Story;
                    var old = g.SideTex; g.SideTex = ArtTexture(job.Result.Picture); SetPicture(a.Panel.Box, g.SideTex); DropBandTexture(ref old);
                    if (g.SideAt == default) g.SideAt = now;
                    a.Settled = false;
                }
            }
            if (g.SideJob != null) return;
            string stamp = SideStamp(g); bool other = g.Kit.Own && g.SideTex != null && g.SideFor != stamp;   // the player card says his goals: a corrected count paints it again
            if (g.HasPhoto && !other) return;
            var image = OurOwnGoal ? OpponentFace(g.Who).Image : ResolveLiveHubFace(g.Who).Image; bool photo = image != null;
            if (!photo && g.SideTex != null && !other) return;
            if (photo) try { Plugin.LoadArtworkDecoder(); } catch (Exception) { photo = false; if (g.SideTex != null) { g.HasPhoto = true; return; } }
            g.HasPhoto = photo;
            string number = g.Card.Number, minute = g.Card.Minute, goals = g.Card.Now, name = g.Card.Name; float height = g.Card.H, scale = g.Scale; var art = a.Art; var kit = g.Kit; string comp = kit.Own ? CompMark.Now : null;
            g.SideJob = Task.Run(() =>   // System and SeasonReview.Core only on this worker
            {
                BoardArt.Picture face = default;
                if (photo)   // decoded for Unity, lowest row first; the painter reads from the top
                    using (DiskWrites.Forbid(PanelRead.Reason))
                        try { var p = ArtworkPixels.Decode(image, 512); if (p != null) { face = new BoardArt.Picture { W = p.Width, H = p.Height, Rgba = (byte[])p.Rgba.Clone() }; BoardArt.Turn(face); } } catch (Exception) { }
                return (stamp, BoardArt.Lay(art.Side(scale, kit, height, number, face, minute, goals, name, CompMark.Of(comp))));
            });
        }

        private void AnimateGoalArt(DateTime now)
        {
            var a = _artGoal; var g = _goalArt; if (a.Settled || !a.On) return;
            float t = (float)(now - a.ShownAt).TotalSeconds, k = a.K, side = g.SideAt == default ? -1f : (float)(now - g.SideAt).TotalSeconds + BoardArt.Scorer.InSide;
            a.Root.Pose(BoardArt.SlideIn(t) * k, 0f, 1f + BoardArt.SlideIn(t) / 40f);
            for (int i = 0; i < g.Shown.Count; i++)
            {
                var l = g.Layers[i]; float here = BoardArt.Arrive(l, t), grown = BoardArt.Grown(l, t);
                g.Shown[i].Pose.Pose(l.Dx * (1f - here) * k, l.Dy * (1f - here) * k, grown > 0f ? here : 0f, grown);
            }
            float way = g.Kit.Shift > 0f ? -k : k; a.Panel.Pose(BoardArt.SideIn(side) * way, 0f, side < 0f ? 0f : 1f);
            bool badge = !g.HasPhoto && a.CrestTex[a.TheirBadge ? 1 : 0] != null && g.SideAt != default; DeskShow(a.Crest.Box, badge);
            if (badge) a.Crest.Pose(BoardArt.SideIn(side) * way, 0f, 1f);
            PoseParts(a, t);
            a.Settled = t > g.Ends && side > .7f;
            if (a.Settled) for (int i = 0; i < a.Used; i++) if (t < a.Parts[i].Born + a.Parts[i].Part.At + a.Parts[i].Part.For) a.Settled = false;
        }
    }
}
