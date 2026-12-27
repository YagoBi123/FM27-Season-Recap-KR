using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // goalfx-v1: a centre goal scene bought in the coin shop, played in the same box as the data-lab plate (ReportPanel.InFmGoalLab).
    // Header, saved place, lifetime, VAR and spoiler rules stay where they are. GoalFxArt paints on a worker; this half only uploads
    // finished pictures, a few per turn, and moves boxes. One style is held at a time. Until it is ready, or if anything goes wrong,
    // the data-lab plate plays as before.
    internal sealed partial class ReportPanel
    {
        private const float FxLeft = 20f, FxTop = 143f;   // where the 1240 x 300 box lies in the scene's own 1280 wide space
        private const int FxTurnBytes = 1_600_000, FxTurnCount = 14;

        private sealed class FxSlot
        {
            internal LabPart Outer, Inner; internal Label Text;
            internal bool Clipped, Rolls, Wipes, Empty; internal int Flap = -1;
            internal Texture2D Own; internal Texture2D[] Pool;
        }

        private sealed class GoalFx
        {
            internal string Id;
            internal GoalFxArt Art; internal Task<GoalFxArt> Loading;
            internal Task<GoalFxArt.Scene> Painting; internal GoalFxArt.Scene Next, Live;
            internal readonly Queue<string> Upload = new();
            internal readonly Dictionary<string, Texture2D> Pictures = new();
            internal readonly List<FxSlot> Slots = new();
            internal VisualElement Root; internal LabPart Stage;
            internal bool Active, Settled, Broken, Warming; internal int Warmed = -1, WarmClub = -1;
            internal DateTime Asked;
            internal Texture2D Home, Away;
            internal byte[] BarBack; internal Task BarJob; internal float BarNext, BarOn = -1f, BarStep; internal bool BarRests;   // goal-bar-v1: the picture being painted while the last one is shown
        }

        // goal-foe-v1: a second scene for a goal against, only when it is another one than ours.
        private readonly GoalFx[] _fxTwo = new GoalFx[2]; private int _fxTurn = -1;
        private int FxSide => _fxTurn >= 0 ? _fxTurn : FoeNow && FoeOwnScene != null ? 1 : 0;
        private GoalFx _fx { get => _fxTwo[FxSide]; set => _fxTwo[FxSide] = value; }
        private string FoeOwnScene => _goalTheirs && _foeScene is { } id && id != OurFxId ? id : null;

        // Worn on its own (ovgoal-glass …) or as the goal piece of a worn 중계 세트 of the same name.
        private string OurFxWord => string.IsNullOrEmpty(_skinPush.Goal) ? _skinSwitch.Goal : _skinPush.Goal;
        private string GoalFxWord => FoeNow ? _foeWord : OurFxWord;
        private string GoalFxId => _fxTurn == 1 ? FoeOwnScene : _fxTurn < 0 && FoeNow ? _foeScene : OurFxId;
        private string OurFxId => GoalFxArt.Known(OurFxWord)
            ?? (string.IsNullOrEmpty(_skinPush.Goal) && string.IsNullOrEmpty(_skinSwitch.Goal)
                ? GoalFxArt.Known(PieceId("goal")) ?? (_styleFeed || _setsOn ? GoalFxArt.Known(_setsPushId) : null) : null);
        private bool GoalPlateLook => PieceStock("goal") || OurFxId != null;
        private bool GoalFxActive => _fx?.Active == true && _igBand?.Lab?.Folded == false;
        private double GoalFxIn => _fx?.Active == true ? (_fx.Live ?? _fx.Next)?.Settle ?? 1.7 : 0;

        private void ReleaseBothFx()
        {
            try { for (_fxTurn = 0; _fxTurn < 2; _fxTurn++) ReleaseGoalFx(); } finally { _fxTurn = -1; }
        }

        private void ReleaseGoalFx()
        {
            var fx = _fx; _fx = null;
            if (fx == null) return;
            foreach (var picture in fx.Pictures.Values) { var one = picture; DropBandTexture(ref one); }
            fx.Pictures.Clear();
            try { fx.Root?.RemoveFromHierarchy(); } catch (Exception) { }
        }

        // The goal piece's ordinary poll. Loads the worn style, then warms its three looks while nothing is on screen.
        // A scene of its own for a goal against comes after ours has its three looks, so the two never load at once.
        private void SyncGoalFx()
        {
            if (_igMode != IgMode.None) { int side = FxSide; try { _fxTurn = side; SyncOneFx(); } finally { _fxTurn = -1; } return; }
            try
            {
                _fxTurn = 0; SyncOneFx();
                if (_fx is { Broken: false, Warmed: < 2 }) return;
                _fxTurn = 1; SyncOneFx();
            }
            finally { _fxTurn = -1; }
        }

        private void SyncOneFx()
        {
            string want = GoalFxId;
            if (want != _fx?.Id && !(_fx?.Active == true && _igMode != IgMode.None))
            {
                ReleaseGoalFx();
                if (want != null) _fx = new GoalFx { Id = want, Loading = Task.Run(() => GoalFxArt.Load(want)) };   // System only on this worker
            }
            var fx = _fx;
            if (fx == null || fx.Broken || R3KickHold()) return;
            try
            {
                if (fx.Loading?.IsCompleted == true)
                {
                    var done = fx.Loading; fx.Loading = null;
                    fx.Art = done.IsCompletedSuccessfully ? done.Result : null;
                    if (fx.Art == null) { FailGoalFx(done.Exception?.GetBaseException().Message ?? "no art"); return; }
                }
                if (fx.Art == null || _igBand?.Lab?.Ready != true || _igMode != IgMode.None) return;
                if (fx.Root == null) { MakeGoalFxRoot(fx); return; }
                if (fx.Slots.Count < 64) { for (int i = 0; i < 8; i++) AddFxSlot(fx); return; }
                int club = GoalFxClub(fx.Id);
                if (club != fx.WarmClub) { fx.WarmClub = club; fx.Warmed = _fxTurn == 1 ? 1 : -1; }   // against: only its quiet look
                if (fx.Warmed >= 2 && !fx.Warming) return;
                if (!fx.Warming)
                {
                    fx.Warming = true;
                    int kind = fx.Warmed + 1;
                    PaintGoalFx(fx, new GoalFxArt.Call { Kind = kind, Home = 1, Word = kind == 2 ? SceneWords.Say("실점") : "GOAL!", English = SceneWords.English, Club = club, HomeName = LiveMatch.MatchNow is { } m ? m.mineHome ? m.home : m.away : "", Sharp = fx.Art.IsBar ? GoalFxSharp() : .75f, Plate = kind == 2 ? "against" : null, Warm = true });
                    return;
                }
                if (!PumpGoalFx(fx)) return;
                fx.Next = null; fx.Warming = false; fx.Warmed = fx.Art.IsBar ? 2 : fx.Warmed + 1;   // a bar has one box for all its looks
                DropFxWords(fx, null);
            }
            catch (Exception e) { FailGoalFx(e.GetBaseException().Message); }
        }

        private void FailGoalFx(string why)
        {
            var fx = _fx;
            if (fx == null) return;
            fx.Broken = true; fx.Active = false; fx.Painting = null; fx.Next = fx.Live = null;
            try { Plugin.L.LogWarning("[goal-fx] " + fx.Id + " off, the usual plate stays: " + why); } catch (Exception) { }
            if (fx.Root != null) SetScorerDisplay(fx.Root, false);
            if (_igBand?.Lab?.Stage != null) SetScorerDisplay(_igBand.Lab.Stage.Box, true);
        }

        private void MakeGoalFxRoot(GoalFx fx)
        {
            fx.Root = BandBox(_igBand.Lab.Root);
            fx.Stage = LabBox(fx.Root);
            SetScorerDisplay(fx.Root, false);
        }

        private void AddFxSlot(GoalFx fx)
        {
            var outer = LabBox(fx.Stage.Box);
            var slot = new FxSlot { Outer = outer, Inner = LabBox(outer.Box) };
            SetScorerDisplay(outer.Box, false);
            fx.Slots.Add(slot);
        }

        // White letters lie on the club colour in most styles, so it is brought down until they read. A white or grey club gets our red.
        private int GoalFxClub(string scene = null)
        {
            var d = LiveMatch.MatchNow;
            bool home = d?.mineHome ?? LiveMatch.CardNow?.MineHome ?? true;
            var c = BoardColor(home ? d?.HomePrimary : d?.AwayPrimary, TryGetOurClubColor() ?? Pc(213, 18, 46));
            if (CompArt.Dyed(scene)) return CompArt.Yarn(BandRgb(c));
            float top = Mathf.Max(c.r, Mathf.Max(c.g, c.b)), low = Mathf.Min(c.r, Mathf.Min(c.g, c.b));
            if (top - low < .12f && top > .35f) c = Pc(213, 18, 46);
            else if (c.r > .7f && c.g > c.r * .6f && c.b < c.g * .6f) c.g *= .72f;   // yellow brought down turns olive, amber stays warm
            return BandRgb(DarkenForContrast(c, .25f));
        }

        private void PaintGoalFx(GoalFx fx, GoalFxArt.Call call)
        {
            var art = fx.Art; var have = new HashSet<string>(fx.Pictures.Keys);
            fx.Next = null; fx.Upload.Clear();
            string comp = CompMark.Now;
            if (art.IsBar && fx.BarJob?.IsCompleted != false) call.Into = fx.BarBack;
            fx.BarBack = null; fx.BarJob = null; fx.BarOn = -1f; fx.BarRests = false;
            fx.Painting = Task.Run(() => { if (art.HasMark && CompMark.Fits(art.Id, comp)) { call.Logo = CompMark.Of(comp); call.LogoOf = comp; if (art.IsBar) call.Parts = CompMark.Parts(art.Id, comp); } return art.Build(call, have, true); });   // System only on this worker
        }

        // True once every picture of the painted scene is on the graphics card.
        private bool PumpGoalFx(GoalFx fx)
        {
            if (fx.Painting != null)
            {
                if (!fx.Painting.IsCompleted) return false;
                var done = fx.Painting; fx.Painting = null;
                if (!done.IsCompletedSuccessfully) throw done.Exception ?? new Exception("painting stopped");
                fx.Next = done.Result;
                foreach (var key in fx.Next.Art.Keys) if (!fx.Pictures.ContainsKey(key)) fx.Upload.Enqueue(key);
            }
            if (fx.Next == null) return false;
            if (fx.Next.Bar != null && fx.Next.BarPx != null) { ShowBar(fx, fx.Next, fx.Next.BarPx); fx.BarBack = fx.Next.BarPx; fx.Next.BarPx = null; fx.Next.Art.Clear(); return true; }
            for (int count = 0, bytes = 0; fx.Upload.Count > 0 && count < FxTurnCount && bytes < FxTurnBytes; count++)
            {
                string key = fx.Upload.Dequeue();
                var (w, h, rgba) = fx.Next.Art[key];
                fx.Pictures[key] = BakeLabPixels(w, h, rgba) ?? throw new Exception("no texture");
                bytes += rgba.Length;
            }
            if (fx.Upload.Count > 0) return false;
            fx.Next.Art.Clear();   // the pixels are uploaded; the scene keeps only names and places
            return true;
        }

        // Words and figures change with every goal, the plates do not.
        private static void DropFxWords(GoalFx fx, GoalFxArt.Scene keep)
        {
            var stay = new HashSet<string>();
            if (keep != null) foreach (var item in keep.Items) if (item.Key != null) stay.Add(item.Key);
            var drop = new List<string>();
            foreach (var key in fx.Pictures.Keys) if (key.Contains('/') && !stay.Contains(key)) drop.Add(key);
            foreach (var key in drop) { var one = fx.Pictures[key]; fx.Pictures.Remove(key); DropBandTexture(ref one); }
        }

        // Called by StartGoalLab once the goal's kind, word and scores are known. False = the data-lab plate plays.
        private bool StartGoalFx(GoalLab g)
        {
            foreach (var one in _fxTwo) if (one != null) { one.Active = false; if (one.Root != null) SetScorerDisplay(one.Root, false); }
            var fx = _fx;
            if (fx == null) return false;
            if (fx.Broken || fx.Art == null || fx.Root == null || fx.Id != GoalFxId || !fx.Art.Has(g.Text) || g.Home < 0 || g.Away < 0) { ShowGoalFx(); return false; }
            bool against = g.Kind == LabKind.Against, cancel = g.Kind == LabKind.Cancel, check = g.Kind == LabKind.Check;
            fx.Warming = false; fx.Live = null; fx.Settled = false; fx.Asked = DateTime.UtcNow;
            PaintGoalFx(fx, new GoalFxArt.Call
            {
                Kind = against || cancel || check ? 2 : g.Kind is LabKind.Goal or LabKind.Stands ? 0 : 1,
                Home = g.Home, Away = g.Away, OldHome = g.OldHome, OldAway = g.OldAway, Side = _igHomeScored ? 0 : 1, Word = g.Text,
                English = SceneWords.English, Head = check ? "VAR" : SceneWords.Say(cancel ? "기록 정정" : against ? "실점" : "골 도착"), Season = GoalFxArt.SeasonOf(GoalFxWord), Minute = _igMinText ?? "", HomeName = _igHomeRaw ?? "", AwayName = _igAwayRaw ?? "",
                Marks = g.Kind is LabKind.Hat or LabKind.Many ? g.Marks.Split(' ', StringSplitOptions.RemoveEmptyEntries) : Array.Empty<string>(),
                Club = GoalFxClub(fx.Id), Sharp = GoalFxSharp(),
                Plate = against ? "against" : cancel ? "cancel" : check ? "check" : g.Kind == LabKind.Stands ? "stands" : null
            });
            fx.Active = true;
            ShowGoalFx();
            return true;
        }

        private static float GoalFxSharp() => Mathf.Clamp(PpPanelScale() * LabSize, .7f, 1.4f);

        private void ShowGoalFx()
        {
            var g = _igBand?.Lab;
            if (g?.Stage == null || _fx?.Root == null) return;
            bool on = GoalFxActive;
            SetScorerDisplay(g.Stage.Box, !on && !FoeLineUp);
            SetScorerDisplay(_fx.Root, on && _fx.Live != null);
        }

        private void DressGoalFx(GoalFx fx)
        {
            var scene = fx.Live = fx.Next; fx.Next = null;
            while (fx.Slots.Count < scene.Items.Count) AddFxSlot(fx);
            for (int i = 0; i < fx.Slots.Count; i++)
            {
                var slot = fx.Slots[i];
                bool on = i < scene.Items.Count;
                SetScorerDisplay(slot.Outer.Box, on);
                slot.Pool = null; slot.Flap = -1;
                if (!on) continue;
                var item = scene.Items[i];
                slot.Rolls = fx.Art.Rolls(item); slot.Wipes = GoalFxArt.Wipes(item);
                bool clip = slot.Rolls || slot.Wipes;
                if (_clip && clip != slot.Clipped) { slot.Clipped = clip; slot.Outer.Box.style.overflow = clip ? _hidden : new StyleEnum<Overflow>(Overflow.Visible); }
                slot.Own = item.Key != null ? fx.Pictures[item.Key] : null;
                slot.Empty = item.Key == null;
                if (slot.Own != null) SetPicture(slot.Inner.Box, slot.Own);
                else slot.Inner.Box.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                if (item.Label != null)
                {
                    slot.Text ??= BandLabel(slot.Outer.Box, Color.white);
                    slot.Text.text = item.Label;
                    slot.Text.style.color = new StyleColor(Pc((byte)(item.LabelInk >> 16), (byte)(item.LabelInk >> 8), (byte)item.LabelInk));
                    slot.Text.style.unityTextAlign = new StyleEnum<TextAnchor>(item.LabelX > 0f || item.LabelMid ? TextAnchor.MiddleCenter : item.LabelRight ? TextAnchor.MiddleRight : TextAnchor.MiddleLeft);
                    slot.Empty = false;
                }
                if (slot.Text != null) SetScorerDisplay(slot.Text, item.Label != null);
                if (!item.Node.Flap) continue;
                var pool = new List<Texture2D>();
                foreach (var other in scene.Items) if (other.Node == item.Node) pool.Add(fx.Pictures[other.Key]);
                slot.Pool = pool.ToArray();
            }
            DropFxWords(fx, scene);
            fx.Home = fx.Away = null;
            BindGoalFxCrests();
            LayoutGoalFx();
        }

        private void BindGoalFxCrests()
        {
            var fx = _fx;
            if (fx?.Active != true || fx.Live == null) return;
            GoalCrests(out var home, out var away);
            if (ReferenceEquals(home, fx.Home) && ReferenceEquals(away, fx.Away)) return;
            fx.Home = home; fx.Away = away; fx.Settled = false;
            for (int i = 0; i < fx.Live.Items.Count; i++)
            {
                if (fx.Live.Items[i].Side is not (0 or 1) || fx.Live.Items[i].Node.Part != GoalFxArt.Part.Crest) continue;
                var crest = fx.Live.Items[i].Side == 0 ? home : away;
                fx.Slots[i].Empty = crest == null;
                if (crest != null) SetPicture(fx.Slots[i].Inner.Box, crest);
            }
        }

        // Every box is placed once; the scene only shifts, turns, fades and scales it.
        private void LayoutGoalFx()
        {
            var fx = _fx; var g = _igBand?.Lab;
            if (fx?.Root == null || g == null) return;
            ShowGoalFx();
            if (fx.Live == null || g.Folded) return;
            float u = g.U;
            BandRect(fx.Root, 0, 0, _igBand.Width, _igBand.Height);
            BandRect(fx.Stage.Box, 0, 0, _igBand.Width, _igBand.Height);
            for (int i = 0; i < fx.Live.Items.Count; i++)
            {
                var item = fx.Live.Items[i]; var slot = fx.Slots[i];
                float x = item.X - FxLeft, y = item.Y - FxTop;
                if (slot.Rolls)
                {
                    float top = item.Node.Y - FxTop - item.RollBox / 2f;
                    BandRect(slot.Outer.Box, (x - 40f) * u, top * u, (item.W + 80f) * u, item.RollBox * u);
                    BandRect(slot.Inner.Box, 40f * u, (y - top) * u, item.W * u, item.H * u);
                }
                else
                {
                    BandRect(slot.Outer.Box, x * u, y * u, item.W * u, item.H * u);
                    BandRect(slot.Inner.Box, 0, 0, item.W * u, item.H * u);
                }
                if (item.Label == null) continue;
                slot.Text.style.fontSize = item.LabelSize * u;
                if (item.LabelX > 0f) BandRect(slot.Text, (item.LabelX - 70f) * u, 0, 140f * u, item.H * u);
                else BandRect(slot.Text, (item.LabelRight ? -400f : item.LabelMid ? -200f : 0f) * u, -30f * u, 400f * u, 60f * u);
            }
            fx.Settled = false;
        }

        private void AnimateGoalFx(float age, float total)
        {
            var fx = _fx;
            if (fx.Live == null)
            {
                bool ready;
                try
                {
                    ready = PumpGoalFx(fx);
                    if (ready) DressGoalFx(fx);
                }
                catch (Exception e) { ready = false; FailGoalFx(e.GetBaseException().Message); }
                if (!ready)
                {
                    if (!fx.Broken && (DateTime.UtcNow - fx.Asked).TotalSeconds < 1.2) return;
                    // Too slow for this goal: the usual plate takes it, from its own beginning.
                    var g = _igBand.Lab;
                    fx.Active = false; fx.Painting = null; fx.Next = null;
                    ShowGoalFx();
                    _igShownAt = DateTime.UtcNow;
                    StartGoalLab(g.Kind, g.Text, g.Marks, plain: true);
                    BindGoalLab(_igMode == IgMode.Moment ? _smChoice : null);
                    return;
                }
                _igShownAt = DateTime.UtcNow; age = 0f; total = (float)GoalTotalNow();   // the clock starts with the first picture
            }
            var scene = fx.Live;
            if (scene.Bar != null) { AnimateGoalBar(fx, scene, age, total); return; }
            float u = _igBand.Lab.U, leave = _igMode == IgMode.BandPullback ? 1f - Mathf.Clamp01(age / (float)IgBandPullback) : Mathf.Clamp01((total - age) / .2f);
            if (_igMode == IgMode.BandPullback) { fx.Stage.Pose(0, 0, leave); return; }
            if (fx.Settled && leave >= 1f) return;   // nothing left to move: no writes until the end
            var all = GoalFxArt.Pose(fx.Art.Stage, null, 0, 1, age);
            fx.Stage.Pose(all.X * u, all.Y * u, leave, 1f, all.R);
            if (fx.Settled) return;
            for (int i = 0; i < scene.Items.Count; i++)
            {
                var item = scene.Items[i]; var slot = fx.Slots[i];
                if (slot.Empty) { slot.Outer.Hide(); continue; }
                var p = fx.Art.At(item, age, out float slide, out int flap);
                float cut = slot.Wipes ? (1f - p.W) * item.W * (item.Node.FromRight ? 1f : -1f) : 0f;
                slot.Outer.Pose((p.X + cut) * u, p.Y * u, p.O, p.Sx, p.R, p.Sy);
                slot.Inner.Pose(-cut * u, slide * u, 1f);
                if (slot.Pool == null || flap == slot.Flap) continue;
                slot.Flap = flap;
                SetPicture(slot.Inner.Box, flap < 0 ? slot.Own : slot.Pool[(flap * 3 + item.I * 5 + 1) % slot.Pool.Length]);
            }
            fx.Settled = age > scene.Settle;
        }

        // ---- goal-bar-v1: one picture for the whole bar ----

        // The same texture for every frame: only its pixels change, nothing is made or thrown away while it plays.
        private void ShowBar(GoalFx fx, GoalFxArt.Scene scene, byte[] px)
        {
            if (fx.Pictures.TryGetValue("bar", out var tex) && tex != null && (tex.width != scene.BarW || tex.height != scene.BarH)) { fx.Pictures.Remove("bar"); DropBandTexture(ref tex); }
            if (tex == null)
            {
                tex = BakeLabPixels(scene.BarW, scene.BarH, px, keep: true) ?? throw new Exception("no texture");
                fx.Pictures["bar"] = tex; return;
            }
            UploadPixels(tex, px);
            _applyPixels.Invoke(tex, _applyPixels.GetParameters().Length == 0 ? null : new object[] { false, false });
        }

        // A worker paints the next picture while this one is shown. When it is late, the last picture simply stays a frame longer: FM never waits.
        private void AnimateGoalBar(GoalFx fx, GoalFxArt.Scene scene, float age, float total)
        {
            if (_igMode == IgMode.BandPullback) { fx.Stage.Pose(0, 0, 1f - Mathf.Clamp01(age / (float)IgBandPullback)); return; }
            float u = _igBand.Lab.U;
            if (fx.BarJob?.IsCompleted == true)
            {
                var job = fx.BarJob; fx.BarJob = null;
                if (!job.IsCompletedSuccessfully) { FailGoalFx(job.Exception?.GetBaseException().Message ?? "painting stopped"); return; }
                ShowBar(fx, scene, fx.BarBack); fx.BarOn = fx.BarNext; fx.Settled = false;
            }
            if (!fx.Settled)
            {
                float at = fx.BarOn < 0f ? scene.Bar.Clock(0f, total) : fx.BarOn;
                fx.Stage.Pose(0, 0, 1f); fx.Slots[0].Outer.Pose(0, 0, 1f); fx.Slots[0].Inner.Pose(0, 0, 1f);
                for (int i = 1; i < scene.Items.Count; i++)
                {
                    var slot = fx.Slots[i]; if (slot.Empty) { slot.Outer.Hide(); continue; }
                    var c = fx.Art.BarCrest(scene, scene.Items[i], at); slot.Outer.Pose(c.X * u, c.Y * u, c.O, c.S); slot.Inner.Pose(0, 0, 1f);
                }
                fx.Settled = true;   // until the next picture
            }
            bool rests = scene.Bar.Resting(age, total);
            if (fx.BarJob != null || rests && fx.BarRests) return;   // it stands still: no painting, no writes until it closes
            if (_uploadPointer == null && age - fx.BarStep < .045f && age >= fx.BarStep) return;   // the slow way of handing pixels over: fewer pictures
            fx.BarRests = rests; fx.BarStep = age;
            float next = fx.BarNext = scene.Bar.Clock(Mathf.Min(age + Mathf.Clamp(Time.unscaledDeltaTime, .004f, .05f), total), total);
            var into = fx.BarBack ??= new byte[scene.BarW * scene.BarH * 4]; var bar = scene.Bar; int w = scene.BarW, h = scene.BarH;
            fx.BarJob = Task.Run(() => bar.Paint(into, w, h, next, true));   // System only on this worker
        }
    }
}
