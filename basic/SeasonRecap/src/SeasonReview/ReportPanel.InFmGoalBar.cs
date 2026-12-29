using System;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>goal-bar-v1: plays a painted bar (GoalBar) on FM, under any box: one picture whose pixels change, and the two crests over it.
    /// MakeBar once; a worker makes a scene with GoalFxArt.Build; ShowBar puts it up; then LayBar when the size changes, DressBar for the crests and TickBar every frame.</summary>
    internal sealed partial class ReportPanel
    {
        private sealed class BarPlay
        {
            internal EventView Events;
            internal LabPart Root, Picture; internal readonly LabPart[] Crest = new LabPart[2]; internal readonly Texture2D[] Club = new Texture2D[2];
            internal GoalFxArt Art; internal GoalFxArt.Scene Scene; internal float U = 1f;
            internal Texture2D Tex; internal byte[] Back; internal Task Job;   // Back: the picture being painted while the last one is shown
            internal float On, Next, Step; internal bool Rests, Still;         // On: the scene's time of the picture on screen
        }

        private BarPlay MakeBar(VisualElement parent)
        {
            var p = new BarPlay { Root = LabBox(parent) }; p.Picture = LabBox(p.Root.Box);
            for (int i = 0; i < 2; i++) p.Crest[i] = LabBox(p.Root.Box);
            return p;
        }

        /// <summary>The memory a new scene may paint in, or null while the last picture is still being painted there.</summary>
        private static byte[] SpareBar(BarPlay p) { bool free = p.Job?.IsCompleted != false; byte[] spare = free ? p.Back : null; p.Back = null; p.Job = null; return spare; }

        // The same texture for every frame and for every goal: only its pixels change, nothing is made or thrown away while it plays.
        private void ShowBar(BarPlay p, GoalFxArt art, GoalFxArt.Scene scene)
        {
            if (scene.Bar.EventEnabled) { ShowEventBar(p, art, scene); return; }
            CloseEvent(p);
            p.Art = art; p.Scene = scene; p.Job = null; p.Rests = false; p.Step = -1f; p.On = scene.BarAt;
            p.Back = scene.BarPx; scene.BarPx = null;
            if (p.Tex != null && (p.Tex.width != scene.BarW || p.Tex.height != scene.BarH)) DropBandTexture(ref p.Tex);
            if (p.Tex != null) { PutBar(p); return; }
            p.Tex = BakeLabPixels(scene.BarW, scene.BarH, p.Back, keep: true) ?? throw new Exception("no texture");
            SetPicture(p.Picture.Box, p.Tex); p.Still = false;
        }

        private void PutBar(BarPlay p)
        {
            UploadPixels(p.Tex, p.Back);
            _applyPixels.Invoke(p.Tex, _applyPixels.GetParameters().Length == 0 ? null : new object[] { false, false });
            p.Still = false;
        }

        /// <summary>Places the scene's 1280 wide space with its corner at left, top of the parent; u = one of its units.</summary>
        private static void LayBar(BarPlay p, float left, float top, float u)
        {
            p.U = u; p.Still = false; if (p.Scene == null) return;
            for (int i = 0; i < 3; i++) { var e = p.Scene.Items[i]; BandRect((i == 0 ? p.Picture : p.Crest[i - 1]).Box, left + e.X * u, top + e.Y * u, e.W * u, e.H * u); }
            if (p.Scene.Bar.EventEnabled) p.Events.Layout(p.Scene.Bar, p.Scene.Items[0], left, top, u);
        }

        private static void DressBar(BarPlay p, Texture2D home, Texture2D away)
        {
            for (int i = 0; i < 2; i++) { var club = i == 0 ? home : away; if (ReferenceEquals(club, p.Club[i])) continue; p.Club[i] = club; p.Still = false; if (club != null) SetPicture(p.Crest[i].Box, club); }
        }

        // A worker paints the next picture while this one is shown. When it is late, the last picture simply stays a frame longer: FM never waits.
        private void TickBar(BarPlay p, float age, float total)
        {
            var scene = p.Scene; if (scene == null) return;
            if (scene.Bar.EventEnabled) TickEventBar(p, age, total);
            else TickPaintedBar(p, scene, age, total);
        }

        // Keep the repaint task's captured locals out of the static plate's frame loop.
        private void TickPaintedBar(BarPlay p, GoalFxArt.Scene scene, float age, float total)
        {
            if (p.Job?.IsCompleted == true)
            {
                var job = p.Job; p.Job = null;
                if (!job.IsCompletedSuccessfully) throw job.Exception?.GetBaseException() ?? new Exception("painting stopped");
                PutBar(p); p.On = p.Next;
            }
            if (!p.Still)
            {
                p.Root.Pose(0, 0, 1f); p.Picture.Pose(0, 0, 1f);
                for (int i = 0; i < 2; i++)
                {
                    if (p.Club[i] == null) { p.Crest[i].Hide(); continue; }
                    var c = p.Art.BarCrest(scene, scene.Items[i + 1], p.On); p.Crest[i].Pose(c.X * p.U, c.Y * p.U, c.O, c.S);
                }
                p.Still = true;   // until the next picture
            }
            bool rests = scene.Bar.Resting(age, total);
            if (p.Job != null || p.Back == null || rests && p.Rests) return;   // it stands still: no painting, no writes until it closes
            // Once everything is in place only the pattern drifts: half as many pictures. The slow way of handing pixels over also gets fewer.
            float wait = _uploadPointer == null ? .045f : age > scene.Settle && total - age > .6f ? .03f : 0f; wait = Mathf.Max(wait, scene.Bar.Calm(age)); if (age - p.Step < wait && age >= p.Step) return;
            p.Rests = rests; p.Step = age;
            float next = p.Next = scene.Bar.Clock(Mathf.Min(age + Mathf.Clamp(Time.unscaledDeltaTime, .004f, .05f), total), total);
            var into = p.Back; var bar = scene.Bar; int w = scene.BarW, h = scene.BarH;
            p.Job = Task.Run(() => bar.Paint(into, w, h, next, true));   // System only on this worker
        }

        private static void DropBar(BarPlay p)
        {
            if (p == null) return;
            CloseEvent(p);
            if (p.Tex != null) DropBandTexture(ref p.Tex);
            p.Scene = null; try { p.Root.Box.RemoveFromHierarchy(); } catch (Exception) { }
        }
    }
}
