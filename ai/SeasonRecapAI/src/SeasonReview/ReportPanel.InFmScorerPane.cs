using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // fm-pane-v1 (jacob 12-23 18:45 KST picked 'B. 경기마다 한 칸'): what opens under the scorer card when the mouse rests on it. BoardArt.Pane paints and times it
    // on a worker, in the colours of the card above; here it is put under the card (over it when there is no room below), slid out and back. The table of
    // ReportPanel.InFmScorerR3.cs stays for a page that sends no matches yet and when anything here fails.
    internal sealed partial class ReportPanel
    {
        private sealed class PaneMade
        {
            internal string Key; internal float Scale; internal BoardArt.Pane Pane; internal BoardArt.Layer[] Layers; internal BoardArt.Part[] Parts; internal Dictionary<string, BoardArt.Picture> Sheets;
            internal readonly List<Texture2D> Tex = new(); internal readonly Dictionary<string, Texture2D> Strips = new();
        }
        private sealed class PaneArt
        {
            internal ArtBoard A; internal LabPart Plate;
            internal readonly List<(LabPart Pose, Texture2D Tex)> Shown = new();
            internal PaneMade Now, Laid; internal Task<PaneMade> Job; internal string Asked;
            internal string Key, Story; internal BoardArt.Kit Kit; internal float KeyWidth; internal bool Drawn, Race;
            internal bool Want, Up; internal float Ends, Wide; internal DateTime ShutAt;
        }

        private PaneArt _pane;
        private string _paneStory, _paneBroken;
        private const float PaneIn = .42f, PaneOut = .27f, PaneFrom = 34f;

        // Every bind and enrichment of the goal comes through here, whatever the look.
        private void PaneStory(FjData fj, bool newGoal)
        {
            if (newGoal) StopPane();
            _paneStory = fj?.Story != null && fj.Story.Contains("\"q\":{", StringComparison.Ordinal) ? fj.Story : null;
        }

        private bool PaneHere(ScorerFjView v) => _paneStory != null && _paneBroken == null && !v.Compact && !ScorerFolded;

        // The older broadcast looks have no kit of their own: their pane takes the card's colours.
        private readonly Dictionary<string, BoardArt.Kit> _paneKits = new();
        private BoardArt.Kit PaneKit(ScorerFjView v)
        {
            if (GoalKitNow() is { } own) return own;
            string style = v.Style ?? ""; if (_paneKits.TryGetValue(style, out var kit)) return kit;
            int bg = R3CardInk(style, FjPlate), cell = R3CardInk(style, FjCell), quiet = R3CardInk(style, FjMuted);
            return _paneKits[style] = new BoardArt.Kit
            {
                Id = "r3" + style, Bg = bg, Cell = cell, Quiet = quiet, Gold = R3CardInk(style, FjGold), Ink = R3CardInk(style, FjText), Old = BoardArt.Between(bg, quiet, .38f),
                Line = cell == bg ? R3CardInk(style, FjLine) : -1, Round = style == "e" ? 0f : 8f
            };
        }

        private void MakePane()
        {
            if (_pane != null || _scorerCard == null) return;
            var p = _pane = new PaneArt { A = new ArtBoard() }; var a = p.A;
            a.Root = LabBox(_scorerCard); a.Root.Box.SendToBack(); a.Root.Box.pickingMode = PickingMode.Position;   // behind the card: it slides out from under it
            p.Plate = LabBox(a.Root.Box); a.Loading = ArtLetters(); DeskShow(a.Root.Box, false);
            var press = Il2CppInterop.Runtime.DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(new Action<PointerDownEvent>(evt =>
            {   // a press keeps it open for this goal and the next ones; another press puts it away
                var v = _fjView; if (v == null || !_scorerShowing || !v.Expanded || evt.button != 0) return;
                bool keep = GoalArtOn && !ScorerDetailPreference; ScorerDetailPreference = keep; v.Expanded = keep; v.DetailDue = DateTime.MinValue;
                ReflowScorerDetails(v, false); PaneFoot();
            }));
            a.Root.Box.RegisterCallback(press, TrickleDown.TrickleDown); _scorerHover.Add(press);
        }

        private void WantPane(bool open)
        {
            if (open) MakePane();
            var p = _pane; if (p == null || p.Want == open) return;
            p.Want = open; if (!open) p.ShutAt = DateTime.UtcNow;
        }

        // At once, without the way back: another goal, another size, the card has gone.
        private void HidePane()
        {
            var p = _pane; if (p == null) return;
            p.Want = false; p.A.On = false; DeskShow(p.A.Root.Box, false);
        }

        private void StopPane()
        {
            var p = _pane; _paneStory = null; if (p == null) return;
            HidePane(); DropPaneMade(ref p.Laid); ClearPane(p); p.Now = null; p.Asked = null;
        }

        private static void ClearPane(PaneArt p)
        {
            foreach (var one in p.Shown) { one.Pose.Box.RemoveFromHierarchy(); var tex = one.Tex; DropBandTexture(ref tex); }
            p.Shown.Clear(); foreach (var part in p.A.Parts) { part.Id = null; DeskShow(part.Pose.Box, false); }
            p.A.Used = 0; DropArtSheets(p.A, false);
        }

        private static void DropPaneMade(ref PaneMade made)
        {
            if (made == null) return;
            foreach (var one in made.Tex) { var tex = one; DropBandTexture(ref tex); }
            foreach (var one in made.Strips.Values) { var tex = one; DropBandTexture(ref tex); }
            made = null;
        }

        private void ReleasePane()
        {
            var p = _pane; _pane = null; if (p == null) return;
            DropPaneMade(ref p.Laid); ClearPane(p); FreeArt(p.A);
        }

        private void FailPane(string why)
        {
            _paneBroken = why;
            try { Plugin.L.LogWarning("[pane] off, the older table stays: " + why); } catch (Exception) { }
            try { var box = _pane?.A.Root.Box; ReleasePane(); box?.RemoveFromHierarchy(); if (_fjView?.Mode != null) ReflowScorerDetails(_fjView, ScorerFolded); } catch (Exception) { }
        }

        // Each frame the scorer card is up. Nothing is painted before the mouse is on the card, nothing is written once the pane stands.
        private void TickPane(ScorerFjView v, DateTime now)
        {
            if (PaneHere(v) && v.Expanded != (_pane?.Want ?? false)) ReflowScorerDetails(v, false);   // the story came after the card was laid out
            var p = _pane;
            if (p == null) { if (!v.Inside || !PaneHere(v)) return; MakePane(); p = _pane; if (p == null) return; }
            var a = p.A;
            if (!PaneHere(v)) { if (a.On || p.Want) HidePane(); return; }
            if (!a.On && !p.Want && !v.Inside && p.Job == null) return;
            try
            {
                if (a.Art == null)
                {
                    if (!a.Loading.IsCompleted) return;
                    if (!a.Loading.IsCompletedSuccessfully) { FailPane(a.Loading.Exception?.GetBaseException().Message ?? "no letters"); return; }
                    a.Art = a.Loading.Result; a.Loading = null;
                }
                bool drawn = GoalArtOn; float wide = drawn ? BoardArt.Scorer.W : Mathf.Clamp(v.BaseW, 480f, 620f), zoom = ArtZoom(a, _mvScorer), k = v.Width / wide * zoom; if (k <= 0f) return;
                float scale = Mathf.Clamp(k * PpPanelScale(), .7f, 2.2f), stale = _mvScorer.Placing ? .12f : .004f; var kit = PaneKit(v);
                if (p.Kit != kit || p.KeyWidth != wide || p.Drawn != drawn || p.Race != v.ShowRace || p.Story != _paneStory)
                {
                    p.Kit = kit; p.KeyWidth = wide; p.Drawn = drawn; p.Race = v.ShowRace; p.Story = _paneStory;
                    p.Key = kit.Id + "|" + wide + "|" + (drawn ? 1 : 0) + (v.ShowRace ? 1 : 0) + "|" + _paneStory;
                }
                string key = p.Key;
                if (p.Job?.IsCompleted == true)
                {
                    var job = p.Job; p.Job = null;
                    if (!job.IsCompletedSuccessfully) { FailPane(job.Exception?.GetBaseException().Message ?? "painting stopped"); return; }
                    DropPaneMade(ref p.Laid);
                    if (job.Result.Key == key) { if (job.Result.Pane != null) p.Laid = job.Result; else { _paneStory = null; HidePane(); ReflowScorerDetails(v, false); return; } }   // nothing to tell, or a letter it does not know
                    else p.Asked = null;
                }
                if (p.Laid != null && LayPane(p.Laid)) { var made = p.Laid; p.Laid = null; PutPane(p, made, kit, wide, now); }
                var have = p.Laid ?? p.Now;
                if (p.Job == null && (have == null || have.Key != key || Mathf.Abs(have.Scale - scale) > stale) && p.Asked != key + scale.ToString("0.###")) AskPane(p, key, kit, scale, wide, drawn, v.ShowRace);
                if (p.Now == null) return;
                if (p.Want && !a.On && (!drawn || _artGoal.On && (now - _artGoal.ShownAt).TotalSeconds > .45))
                {   // out it comes; every opening is told from the start
                    a.On = true; a.Settled = false; a.Dressed = false; a.ShownAt = now; foreach (var part in a.Parts) part.Id = null;
                    PlacePane(p, v, k, true); PaneFoot(); DeskShow(a.Root.Box, true);
                }
                if (!a.On) return;
                PlacePane(p, v, k, false);
                float gone = p.Want ? 0f : (float)(now - p.ShutAt).TotalSeconds / PaneOut;
                if (gone >= 1f) { a.On = false; DeskShow(a.Root.Box, false); return; }
                float t = (float)(now - a.ShownAt).TotalSeconds, open = Mathf.Clamp01(t / PaneIn); open = 1f - (1f - open) * (1f - open) * (1f - open);
                if (!a.Dressed) { a.Dressed = true; DressParts(a, p.Now.Parts, t); foreach (int i in Enumerable.Range(0, p.Shown.Count)) if (p.Now.Layers[i].Id == "mesh") p.Shown[i].Pose.Box.BringToFront(); }
                float here = open * (1f - Mathf.Clamp01(gone));
                if (kit.Own) CastArrival(a.Root, kit.Wear.Wear, here, k, wide, p.Now.Pane.H, p.Up ? -1f : 1f);
                else a.Root.Pose(0f, (p.Up ? 1f : -1f) * PaneFrom * k * (1f - here), here);
                if (a.Settled) { if (here >= 1f && !_mvScorer.Placing && Time.frameCount % 12 == 0) a.Root.Sit(zoom); return; }
                for (int i = 0; i < p.Shown.Count; i++) { var l = p.Now.Layers[i]; float on = l.Id == "plate" ? 1f : BoardArt.Arrive(l, t); p.Shown[i].Pose.Pose(0f, l.Dy * (1f - on) * k, on); }
                PoseParts(a, t);
                if (t < BoardArt.Pane.InBar) for (int i = 0; i < p.Shown.Count; i++) if (p.Now.Layers[i].Id == "race")
                {   // his rolling figures come in with their row, not before it
                    float on = BoardArt.Arrive(p.Now.Layers[i], t); for (int n = 0; n < a.Used; n++) if (a.Parts[n].Part.Look == BoardArt.Look.Reel) a.Parts[n].Pose.Pose(0f, p.Now.Layers[i].Dy * (1f - on) * k, on);
                }
                a.Settled = t > p.Ends;
            }
            catch (Exception e) { FailPane(e.GetBaseException().Message); }
        }

        private void AskPane(PaneArt p, string key, BoardArt.Kit kit, float scale, float wide, bool foot, bool race)
        {
            p.Asked = key + scale.ToString("0.###"); string story = _paneStory; var art = p.A.Art.Faced(kit.Digits);
            p.Job = Task.Run(() =>   // System only on this worker
            {
                var made = new PaneMade { Key = key, Scale = scale }; var pane = BoardArt.Pane.Read(story, race);
                if (pane == null || !pane.Can(art)) return made;
                pane.Lay(art, kit, wide, foot); made.Pane = pane; made.Layers = pane.Layers(art, scale, kit, "누르면 계속 펼쳐 둬요", "누르면 접어요"); made.Parts = pane.Parts(art, kit);
                made.Sheets = art.Sheets(made.Parts, scale, new HashSet<string>());
                for (int i = 0; i < made.Layers.Length; i++) made.Layers[i].Picture = BoardArt.Lay(made.Layers[i].Picture);
                foreach (string one in made.Sheets.Keys.ToArray()) made.Sheets[one] = BoardArt.Lay(made.Sheets[one]);
                return made;
            });
        }

        // A few pictures a frame, at most about 3 ms. True = all there.
        private bool LayPane(PaneMade made)
        {
            long until = System.Diagnostics.Stopwatch.GetTimestamp() + System.Diagnostics.Stopwatch.Frequency * 3 / 1000;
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

        private void PutPane(PaneArt p, PaneMade made, BoardArt.Kit kit, float wide, DateTime now)
        {
            var a = p.A; ClearPane(p); p.Now = made; p.Wide = wide; a.K = 0f; a.Dressed = a.Settled = false;
            foreach (var one in made.Strips) a.Sheets[one.Key] = one.Value;
            for (int i = 0; i < made.Layers.Length; i++)
            {
                var pose = i == 0 ? p.Plate : LabBox(a.Root.Box); SetPicture(pose.Box, made.Tex[i]); made.Layers[i].Picture = default;
                if (i > 0) p.Shown.Add((pose, made.Tex[i])); else DropBandTexture(ref a.StillTex);
                if (i == 0) a.StillTex = made.Tex[i];
            }
            made.Layers = made.Layers.Skip(1).ToArray();   // the plate moves only with the whole pane
            foreach (var part in a.Parts) part.Pose.Box.BringToFront();
            p.Ends = BoardArt.Scorer.Ends(made.Layers, made.Parts); PaneFoot();
        }

        // Below the card, or above it when only there is room. Written when the card's size or the side changes, not while it is dragged.
        private void PlacePane(PaneArt p, ScorerFjView v, float k, bool choose)
        {
            var a = p.A; float zoom = Mathf.Max(.01f, a.Zoom), tall = p.Now.Pane.H * k / zoom; bool up = p.Up;
            var card = _scorerCard.worldBound; var screen = v.Root.worldBound;
            if (card.height > 0f && screen.height > 0f)
            {
                float real = tall * card.height / v.Height, below = screen.yMax - card.yMax, above = card.yMin - screen.yMin;
                bool fits = (up ? above : below) >= real; if (choose || !fits) up = below < real && above > below;
            }
            if (!choose && up == p.Up && Mathf.Abs(a.K - k) < .0005f) return;
            p.Up = up; if (Mathf.Abs(a.K - k) >= .0005f) { a.K = k; a.Dressed = false; a.Settled = false; }
            float hidden = BoardArt.Pane.Hidden * k, wide = v.Width * zoom, high = tall * zoom; a.Root.Fit(1f / zoom);
            BandRect(a.Root.Box, 0f, up ? -tall : v.Height, wide, high);
            BandRect(p.Plate.Box, 0f, up && p.Kit?.Own != true ? 0f : -hidden, ArtPx(wide), ArtPx(high + hidden));
            for (int i = 0; i < p.Shown.Count; i++) { var l = p.Now.Layers[i]; BandRect(p.Shown[i].Pose.Box, l.X * k, l.Y * k, ArtPx(l.W * k), ArtPx(l.H * k)); }
        }

        // Which of the two lines of help is there.
        private void PaneFoot()
        {
            var p = _pane; if (p?.Now == null) return;
            for (int i = 0; i < p.Shown.Count; i++) { string id = p.Now.Layers[i].Id; if (id is "foot" or "open") DeskShow(p.Shown[i].Pose.Box, id == "open" == ScorerDetailPreference); }
        }
    }
}
