using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // mvp-clip-v1 (jacob 12-27 "Mvp는 영상형식도좋을듯"): the film before the season MVP, over the painted stage of chapter 5. A cover with the dark man lies on the stage until
    // it is pressed, then about ten seconds of hints and scenes run (RecapFilm.cs, the twin of live/mod-mvpclip.js), then the stage is there with a small
    // button to see it again. Drawn as lines and fields like the broadcast graphics; nothing is drawn while the cover or the stage stands still.
    internal sealed partial class ReportPanel
    {
        private sealed class A3FilmView
        {
            internal VisualElement Box, Canvas; internal readonly CastView Pen = new(); internal readonly CastInk Ink = new();
            internal RecapFilm Film; internal string Key; internal float U, W, H, Stage; internal double T; internal DateTime Last; internal bool Failed; internal RxBindings Bind;
        }

        private A3FilmView _a3Film; private RecapFilm _a3FilmNext;   // the film of the awards on the page, set by A3Awards
        private static readonly HashSet<string> A3FilmSeen = new(StringComparer.OrdinalIgnoreCase);   // opened since FM started; the page remembers for good

        private string A3FilmKey => Rx.Data.Career + "|" + Rx.Data.Club + "|" + Rx.Data.Season;

        /// <summary>The film of this MVP: the page's own, with the goals 야고비 saw, or one from FM's numbers. Null = nothing to show, the stage stands open.</summary>
        private RecapFilm A3FilmOf(PlayerSeason p, IReadOnlyDictionary<string, double> stats, int ink) =>
            A3FunBook?.Film is { } film && string.Equals(film.Name, p.Name, StringComparison.Ordinal) ? film : RecapFilm.Of(p, stats, ink);

        // slot: the whole box of the awards; its Id says how wide the stage is.
        private void A3FilmSlot(VisualElement box, BoardArt.Slot slot, float k)
        {
            A3DropFilm();
            var film = _a3FilmNext; box.pickingMode = PickingMode.Ignore;
            if (film == null || LiveMatch.LiveNow || !float.TryParse(slot.Id, NumberStyles.Float, CultureInfo.InvariantCulture, out float stage)) { box.RemoveFromHierarchy(); return; }
            var v = _a3Film = new A3FilmView { Box = box, Film = film, Key = A3FilmKey, W = slot.W, H = slot.H, U = k, Stage = stage, Bind = _rxBinding };
            v.Pen.K = Math.Max(.5f, _rxPixelsPerUnit); v.Pen.Draw = DelegateSupport.ConvertDelegate<Il2CppSystem.Action<MeshGenerationContext>>(new Action<MeshGenerationContext>(ctx => A3FilmPaint(v, ctx)));
            if (A3FilmSeen.Contains(v.Key) || A3FunBook?.Seen == true) A3FilmAgain(v); else A3FilmCover(v);
        }

        private void A3FilmClear(A3FilmView v) { if (v.Canvas != null) v.Canvas.generateVisualContent = null; v.Canvas = null; v.Pen.WordLayer = null; v.Pen.Labels.Clear(); v.Pen.Written.Clear(); v.Pen.WordsUp = 0; v.T = -1; v.Box.Clear(); }

        // One layer to press and to draw on: w in units of the picture, u = screen units for one unit of the ink.
        private VisualElement A3FilmLayer(A3FilmView v, float w, float inkX, float inkW, float inkH, float u, Action click)
        {
            A3FilmClear(v);
            var hit = BandBox(v.Box); BandRect(hit, 0, 0, w * v.U, v.H * v.U); hit.style.backgroundColor = new StyleColor(LabInk(0x070506)); hit.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden); Round(hit, 10f * v.U);
            v.Canvas = BandBox(hit); BandRect(v.Canvas, inkX, 0, inkW * u, inkH * u); v.Canvas.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden); v.Canvas.generateVisualContent = v.Pen.Draw;
            v.Pen.WordLayer = BandBox(v.Canvas); BandRect(v.Pen.WordLayer, 0, 0, inkW * u, inkH * u); v.Pen.U = u;
            hit.pickingMode = PickingMode.Position; A3FilmClick(v, hit, click);
            return hit;
        }

        private void A3FilmCover(A3FilmView v)
        {
            A3FilmLayer(v, v.Stage, 0, v.Stage, v.H, v.U, () => A3FilmRun(v));
            v.Film.Closed(v.Ink, v.Stage, v.H); PlaceInkWords(v.Pen, v.Ink); v.Canvas.MarkDirtyRepaint();
        }

        private void A3FilmRun(A3FilmView v)
        {
            if (_a3Film != v) return;
            A3FilmSeen.Add(v.Key);
            if (LiveMatch.LiveNow) { A3FilmAgain(v); return; }
            float u = Math.Min(v.W / 1456f, v.H / 818f) * v.U, side = (v.W * v.U - 1456f * u) / 2f;   // the whole picture, in the middle of the box
            var hit = A3FilmLayer(v, v.W, side, 1456f, 818f, u, () => { if (_a3Film == v) A3FilmAgain(v); });
            if (side > 90f * v.U)
            {
                var tip = BandLabel(hit, LabInk(0xcfc8bf), TextAnchor.MiddleCenter); tip.text = "누르면 건너뛰어요"; tip.style.fontSize = Math.Max(11.5f / v.Pen.K, 15f * v.U); BandRect(tip, v.W * v.U - side, 12f * v.U, side, 30f * v.U);
            }
            v.T = 0; v.Last = DateTime.UtcNow; A3FilmDraw(v);
        }

        private void A3FilmAgain(A3FilmView v)
        {
            A3FilmClear(v);
            float size = Math.Max(11.5f / v.Pen.K, 16f * v.U), wide = Math.Max(156f * v.U, size * 8.5f), high = Math.Max(36f * v.U, size * 2f);
            var again = BandBox(v.Box); BandRect(again, (v.Stage - 16f) * v.U - wide, 16f * v.U, wide, high); again.style.backgroundColor = new StyleColor(LabInk(0x0b0a0a, .72f)); Round(again, 6f * v.U);
            var word = BandLabel(again, LabInk(0xf3d27a), TextAnchor.MiddleCenter); word.text = "영상 다시 보기"; word.style.fontSize = size; BandRect(word, 0, 0, wide, high);
            again.pickingMode = PickingMode.Position; A3FilmClick(v, again, () => A3FilmRun(v));
        }

        // The cover, the running film and the button follow each other long after the chapter was built.
        private void A3FilmClick(A3FilmView v, VisualElement box, Action click)
        {
            var before = _rxBinding;
            _rxBinding = before ?? v.Bind;
            try { RxAction(box, click); }
            finally { _rxBinding = before; }
        }

        // Each frame while the recap is open; only a running film costs anything.
        private void A3FilmTick()
        {
            if (_a3Film is not { } v) return;
            if (v.Box.panel == null) { A3DropFilm(); return; }
            if (v.T < 0) return;
            var now = DateTime.UtcNow; v.T += Math.Min(.1, Math.Max(0, (now - v.Last).TotalSeconds)); v.Last = now;
            if (v.Failed || LiveMatch.LiveNow || v.T >= v.Film.End) { A3FilmAgain(v); return; }
            A3FilmDraw(v);
        }

        private void A3FilmDraw(A3FilmView v) { v.Film.Draw(v.Ink, (float)v.T); PlaceInkWords(v.Pen, v.Ink); v.Canvas.MarkDirtyRepaint(); }

        // Called by the engine when the canvas is drawn anew. Never throws into it.
        private static void A3FilmPaint(A3FilmView v, MeshGenerationContext ctx)
        {
            try { if (v.Canvas != null) PaintInk(ctx.painter2D, v.Ink, v.Pen.U); }
            catch (Exception e) { if (!v.Failed) Plugin.L.LogWarning("[mvp-film] drawing: " + e.GetBaseException().Message); v.Failed = true; }
        }

        private void A3DropFilm() { if (_a3Film is { } v) { _a3Film = null; A3FilmClear(v); } }
    }
}
