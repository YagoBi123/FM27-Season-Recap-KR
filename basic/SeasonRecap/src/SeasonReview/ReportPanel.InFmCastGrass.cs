using System;
using System.IO;
using UnityEngine;

namespace SeasonReview
{
    // grass-cast-v1 (jacob 12-28 "이런것도 화면위로 볼수없나?", "자연스럽게", "19개 전부 만들기"): a graphic that has a place lies on FM's own pitch. What is drawn: Core/CastLay. Here: when it can, and how it gets there.
    // Two ways: over the picture, see-through (sure), or as a sheet in FM's scene, so that the men stand in front of it (CastSod). config/yagobi-grass.txt picks one and starts the test; without the file nothing is read.
    internal sealed partial class ReportPanel
    {
        private const float CastGrassLong = 5.2f, CastGrassLeast = 2.8f;
        private readonly CastTurf _castTurf = new(); private CastSod _castSheet;
        private bool _castDeep = GrassDeep, _castCards; private int _castCuts; private DateTime _castPathBy, _castGoneAt, _castNextGrass; private string _castGrassSet;
        private const bool GrassDeep = true;   // seen in FM 12-28: the men stand in front of it
        private static readonly string[] CastTrialWords = { "test", "deep", "over", "card", "slow" }; private string[] _castOnly = Array.Empty<string>();   // any other word is a kind: "test pull more" tries these two only
        private static readonly string CastGrassFile = Path.Combine(BepInEx.Paths.ConfigPath, "yagobi-grass.txt");
        private static readonly bool CastGrassAsked = File.Exists(CastGrassFile);   // there when FM started: only then it is looked at

        /// <summary>It has a place on the pitch.</summary>
        private bool CastLays(CastScene scene) => !_castSample && !_castCards && CastLay.Marks(scene) != null;

        /// <summary>The camera shows that place now, and long enough.</summary>
        private bool CastFits(CastScene scene, DateTime now, out string why)
        {
            why = "FM does not show the pitch"; if (_castDetail is not { } m || !CastOnGrass(m)) return false;
            why = "the place on the screen is not known"; if (!_castFeed.Laid) return false;
            bool foe = scene is CastWall { Theirs: true } or CastOffside { Theirs: true }, raw = scene is CastPath or CastTail or CastFree; int way = _castFeed.Attack;
            why = "the sides are not known"; if (!raw && way == 0) return false;
            double left = _castFeed.ClipLeft(); why = "the clip ends"; if (left >= 0 && left < (scene is CastFree ? 1 : CastGrassLeast)) return false;
            scene.Flip = !raw && (way < 0) != foe;
            float k = PpPanelScale(), u = Mathf.Min(Screen.width / k / CastWide, Screen.height / k / CastHigh);
            why = "no camera"; if (!_castFeed.Aim(Screen.width / k / u, Screen.height / k / u)) return false;
            _castTurf.Wide = Screen.width / k / u; _castTurf.High = Screen.height / k / u; FindShut(_castTurf); bool was = _castEye.Ground; _castEye.Ground = true; _castEye.Live = !GoalReplay;
            try { return CastLay.Fits(scene, _castTurf, _castEye, out why); } finally { _castEye.Ground = was; }
        }

        // The small windows of the app over FM, in units of the picture: no figure under the fan chat (PC 12-28).
        private void FindShut(CastTurf g)
        {
            g.Shut.Clear();
            try
            {
                var fm = GetForegroundWindow(); var zero = new TbPoint(); if (!GameHasFocus() || fm == IntPtr.Zero || !GetClientRect(fm, out var area) || !ClientToScreen(fm, ref zero)) return;
                float sw = area.Right - area.Left, sh = area.Bottom - area.Top, kx = g.Wide / sw, ky = g.High / sh; if (sw < 200f || sh < 200f) return; var window = fm;
                for (int i = 0; i < 60 && (window = GetWindow(window, 3 /* the next one above */)) != IntPtr.Zero; i++)
                {
                    if (!IsWindowVisible(window) || !GetWindowRect(window, out var r) || (float)(r.Right - r.Left) * (r.Bottom - r.Top) > sw * sh * .4f || r.Right <= zero.X || r.Left >= zero.X + sw || r.Bottom <= zero.Y || r.Top >= zero.Y + sh) continue;
                    if (GetLayeredWindowAttributes(window, out _, out byte alpha, out uint how) && (how & 2) != 0 && alpha < 40) continue;
                    GetWindowThreadProcessId(window, out var pid); if (IsYagobi(pid)) g.Shut.Add(new CastGrip.Area { X = (r.Left - zero.X) * kx, Y = (r.Top - zero.Y) * ky, W = (r.Right - r.Left) * kx, H = (r.Bottom - r.Top) * ky });
                }
            }
            catch (Exception) { g.Shut.Clear(); }
        }

        private void LayCast(CastScene scene, DateTime now)
        {
            scene.Turf = null; if (!CastLays(scene)) return;
            if (!CastFits(scene, now, out string why)) { if (_castLogs < 60) Plugin.L.LogInfo("[cast] " + scene.Kind + " as a card: " + why); return; }
            scene.Turf = _castTurf; _castTurf.Fresh(); _castTurf.Deep = _castDeep && (_castSheet ??= new CastSod()).Ready(_castFeed.Lens); _castFeed.Hold = true; _castCuts = _castFeed.Cuts; _castGoneAt = default;
            double left = _castFeed.ClipLeft(); bool slow = SlowCast(scene, left); if (slow) left += CastSlow.Cost; if (scene.Trial || scene is not (CastFree or CastLive)) scene.Length = (float)Math.Clamp(left < 0 ? CastGrassLong : left - .1, CastGrassLeast, CastGrassLong);
            if (_castLogs < 60) Plugin.L.LogInfo(FormattableString.Invariant($"[cast] {scene.Kind} on the grass, {(_castTurf.Deep ? "behind the men" : "over the picture")}, {scene.Length:0.0} s"));
        }

        // ---- slow-v1 (jacob 12-28 "아 근데 슬로우도 괜찮아보이고"): switched on by the user (ui.castslow), the picture runs slower for two seconds while the graphic lies there ----
        private string _castSlowKind; private int _castSlowLast, _castSlowRan; private long _castSlowAt, _castSlowDone;
        private bool SlowCast(CastScene scene, double left)
        {
            bool trial = _castTried != null && scene.Trial;
            if (!CastSlow.Enabled(InFmCfg.GetStr("ui", "castslow", ""), trial, _castTrialSlow)) return false;
            if (GoalReplay || !_castFeed.Alone || !CastSlow.Suits(scene.Kind) || !SlowPlay.Hook()) return false;
            long ms = Environment.TickCount64; if (!SlowPlay.Clock.Start(scene.Kind, left, ms, trial)) return false;
            SlowPlay.Clear(); _castSlowKind = scene.Kind; _castSlowLast = _castFeed.Slice; _castSlowRan = 0; _castSlowAt = ms; _castSlowDone = 0; Plugin.L.LogInfo("[slow] " + scene.Kind + " begins"); return true;
        }

        // For the log, once it is over: how far FM's clock went (four slices a second); a jump to the next clip does not count.
        private void MindSlow()
        {
            if (_castSlowKind == null) return; int at = _castFeed.Slice; if (at >= 0 && _castSlowLast >= 0 && at - _castSlowLast is > 0 and < 8) _castSlowRan += at - _castSlowLast; _castSlowLast = at;
            long ms = Environment.TickCount64; if (SlowPlay.Clock.Runs(ms)) return; if (_castSlowDone == 0) _castSlowDone = ms;
            if (SlowPlay.Seen && !SlowPlay.Back && ms - _castSlowDone < 1000) return;   // FM's next question says what speed it is back to
            if (!SlowPlay.Seen) SlowPlay.Clock.Unseen(); double took = (_castSlowDone - _castSlowAt) / 1000d;
            Plugin.L.LogInfo(FormattableString.Invariant($"[slow] {_castSlowKind}: {_castSlowRan / 4d:0.0} s of the match in {took:0.0} s; {SlowPlay.Said()}")); _castSlowKind = null;
        }

        /// <summary>Once a frame while one lies there. False = it is gone.</summary>
        private bool MindGrass(CastScene scene, DateTime now)
        {
            if (_castFeed.Cuts != _castCuts)
            {
                _castCuts = _castFeed.Cuts;   // another camera: at once, with the picture, or it lies well there too
                _castTurf.Begin(scene.Flip, _castEye); if (!_castEye.Ready || !CastLay.Fits(scene, _castTurf, _castEye, out _)) { DropCast(); return false; }
                _castTurf.Fresh();
            }
            if (_castLeaving) return true;
            _castTurf.Begin(scene.Flip, _castEye);
            if (!_castEye.Ready || CastLay.Gone(scene, _castTurf)) { if (_castGoneAt == default) _castGoneAt = now; else if ((now - _castGoneAt).TotalSeconds > .6) EndCast(now); } else _castGoneAt = default;
            if (_castFeed.ClipLeft() is >= 0 and var left && left < CastScene.Leave) EndCast(now);   // gone before FM cuts away
            return true;
        }

        private void LiftCast() { _castFeed.Hold = false; if (_castSlowKind != null) SlowPlay.Clock.Stop(); _castSheet?.Hide(); if (_cast != null) _cast.Turf = null; }
        private void DropSheet() { _castSheet?.Drop(); _castSheet = null; }
        private void LaySheet(CastTurf turf) { turf.Fade *= _castGrip.See; if (_castSheet != null && _castSheet.Lay(turf, _castFeed.Pitch, _castFeed.Lens)) return; turf.Deep = false; _castDeep = false; Plugin.L.LogWarning("[cast] the sheet on the pitch failed, over the picture from now on"); }

        /// <summary>44: where our crosses of the first half came down. The break shows no pitch, so it waits for the second half.</summary>
        private CastCross CastCrossDue(DateTime now, LiveMatch.Detail m)
        {
            if (_castCrossShown || _castCards || _castCrosses.All.Count < 5 || !CastOnGrass(m) || !_castFeed.Moving || FirstMinuteNumber(m.time ?? "") is not (>= 47 and <= 75) || InFmStatsHeld || IsInFmScorerShowing || !Calm(now, CalmGap)) return null;
            int third = _castCrosses.Most(out int most); var look = new CastCross { S = new(_castCrosses.All), Third = third, Most = most, When = "전반", Late = true };
            if (!_castOn.Contains("cross") || !CastFits(look, now, out _) && (FirstMinuteNumber(m.time) < 68 || !CastLasts(4, now))) return null;   // not once in twenty minutes: then as a card
            _castCrossShown = true; return look;
        }

        // ---- the test: every one of them, one after the other, from the men who stand there now ----
        private bool[] _castTried; private bool _castTrialSlow; private int _castTries, _castTryLast = -1; private DateTime _castTryAt, _castTryFrom;
        private void ReadCastGrass(DateTime now)
        {
            if (!CastGrassAsked || now < _castNextGrass) return; _castNextGrass = now.AddSeconds(3);
            string set = ""; try { if (File.Exists(CastGrassFile)) set = File.ReadAllText(CastGrassFile).Trim(); } catch (Exception) { return; }
            if (set == _castGrassSet) return; _castGrassSet = set; _castDeep = set.Contains("deep") || GrassDeep && !set.Contains("over"); _castCards = set.Contains("card");
            var words = set.Split(new[] { ' ', ',', '\n', '\r', '\t' }, StringSplitOptions.RemoveEmptyEntries);
            _castTried = Array.IndexOf(words, "test") >= 0 ? new bool[CastTrial.Count] : null;
            _castTrialSlow = Array.IndexOf(words, "slow") >= 0;
            _castOnly = Array.FindAll(words, s => Array.IndexOf(CastTrialWords, s) < 0); _castTries = 0; _castTryLast = -1; Plugin.L.LogInfo("[cast] grass: " + set);
        }

        // Why nothing lies there (PC 12-28: a whole half without one, and no word in the log). In the test every ten seconds; else only when the pitch or the sides are still not known after a minute of play, five times in a match.
        private DateTime _castNextWhy; private int _castWaits;
        private void SayGrass(DateTime now, LiveMatch.Detail m)
        {
            if (now < _castNextWhy) return; _castNextWhy = now.AddSeconds(10); bool test = _castTried != null, grass = CastOnGrass(m);
            if (!test && (!grass || _castCards || _castFeed.Laid && _castFeed.Attack != 0)) { _castWaits = Math.Max(0, _castWaits - 1); return; }
            if (test ? _castWaits++ >= 400 : ++_castWaits is < 6 or > 10) return;
            string fits = ""; if (test && grass && _castFeed.Attack != 0 && _castFeed.Ring.Back(0) is { } look) for (int i = 0; i < CastTrial.Count; i++) if (!_castTried[i]) fits += CastTrial.Make(i, look, _castFeed.Attack > 0) is not { } one ? $" {i}: no picture" : CastFits(one, now, out string why) ? $" {one.Kind}: fits" : $" {one.Kind}: {why}";
            Plugin.L.LogInfo($"[cast] grass waits: pitch shown {grass}, replay {GoalReplay}, {_castFeed.State()}{(fits == "" ? "" : ", owed" + fits)}");
        }

        /// <summary>True = the test has the graphics now.</summary>
        private bool TryCastGrass(DateTime now, LiveMatch.Detail m)
        {
            SayGrass(now, m); if (_castTried == null) return false;
            if (_castTryLast >= 0 && (now - _castTryFrom).TotalSeconds < 2.5) { _castTried[_castTryLast] = false; _castTries--; _castTryAt = now.AddSeconds(6); Plugin.L.LogInfo("[cast] grass test: cut short, once more later"); }   // FM went elsewhere before anybody could look at it
            _castTryLast = -1;
            int all = _castOnly.Length > 0 ? _castOnly.Length : CastTrial.Count;
            if (_castTries >= all) { Plugin.L.LogInfo("[cast] grass test over, all " + all); _castTried = null; return false; }
            if (IsInFmGoalShowing || IsInFmMomentShowing || _pkVisible) { _castTryAt = now.AddSeconds(2); return true; }   // they would take it away again at once
            if (now < _castTryAt || !CastOnGrass(m) || GoalReplay || _castFeed.Attack == 0 || _castFeed.Ring.Back(0) is not { } look) return true;
            _castTryAt = now.AddSeconds(.5);
            for (int i = 0; i < CastTrial.Count; i++)   // the first one that is still owed and lies well where the ball is now
            {
                if (_castTried[i] || CastTrial.Make(i, look, _castFeed.Attack > 0) is not { } scene || _castOnly.Length > 0 && Array.IndexOf(_castOnly, scene.Kind) < 0 || !CastFits(scene, now, out _)) continue;
                _castTried[i] = true; _castTryLast = i; _castTryFrom = now; Plugin.L.LogInfo($"[cast] grass test {++_castTries}/{all}: {scene.Kind}"); _castTryAt = now.AddSeconds(CastGrassLong + 1); StartCast(scene, now); break;
            }
            return true;
        }
    }

    /// <summary>One mesh a few centimetres over FM's pitch. FM draws it with its own men, so they stand in front of it.</summary>
    internal sealed class CastSod
    {
        private const double Lift = .04;   // metres over the grass
        private static readonly string[] Shaders = { "Sprites/Default", "Universal Render Pipeline/2D/Sprite-Unlit-Default", "Hidden/Internal-Colored", "UI/Default", "Universal Render Pipeline/Particles/Unlit", "Universal Render Pipeline/Unlit", "HDRP/Unlit" };
        private GameObject _host; private Mesh _mesh; private Material _paint; private MeshRenderer _out; private bool _failed, _linear; private double _last;
        private readonly System.Collections.Generic.List<float> _at = new(), _a = new(); private readonly System.Collections.Generic.List<int> _rgb = new(), _tri = new();

        internal bool Ready(Camera lens)
        {
            if (_failed || lens == null) return false; if (_host != null) return true;
            try
            {
                Shader shader = null; string found = ""; foreach (string name in Shaders) { var one = Shader.Find(name); if (one == null) continue; bool ok = one.isSupported; found += (found == "" ? "" : ", ") + name + (ok ? "" : " (not supported)"); if (ok && shader == null) shader = one; }
                var pipe = UnityEngine.Rendering.GraphicsSettings.currentRenderPipeline; _linear = QualitySettings.activeColorSpace == ColorSpace.Linear;
                Plugin.L.LogInfo($"[cast] sheet: pipeline {(pipe == null ? "built-in" : pipe.name)}, linear {_linear}, shaders {(found == "" ? "none" : found)}");
                if (shader == null) { _failed = true; return false; }
                _host = new GameObject("YagobiGrass"); UnityEngine.Object.DontDestroyOnLoad(_host); _mesh = new Mesh(); _mesh.MarkDynamic(); _paint = new Material(shader) { renderQueue = 3000 }; _paint.mainTexture = Texture2D.whiteTexture;
                if (_paint.HasProperty("_ZWrite")) _paint.SetFloat("_ZWrite", 0); if (_paint.HasProperty("_ZTest")) _paint.SetFloat("_ZTest", 4); if (_paint.HasProperty("_Cull")) _paint.SetFloat("_Cull", 0);
                if (_paint.HasProperty("_SrcBlend")) _paint.SetFloat("_SrcBlend", 5); if (_paint.HasProperty("_DstBlend")) _paint.SetFloat("_DstBlend", 10);   // SrcAlpha, OneMinusSrcAlpha
                _host.AddComponent<MeshFilter>().sharedMesh = _mesh; _out = _host.AddComponent<MeshRenderer>(); _out.sharedMaterial = _paint; _out.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; _out.receiveShadows = false;
                return true;
            }
            catch (Exception e) { _failed = true; Plugin.L.LogWarning("[cast] sheet: " + e.GetBaseException().Message); Drop(); return false; }
        }

        internal bool Lay(CastTurf turf, CastMath.Fit pitch, Camera lens)
        {
            try
            {
                if (_host == null || lens == null) return false;
                double sum = turf.Fade * 7919; foreach (float v in turf.Points) sum = sum * 1.0000001 + v; foreach (var p in turf.Pieces) sum += p.A * 31 + p.Rgb * 1e-7; if (sum == _last) return true; _last = sum;   // the same as in the frame before
                int seen = lens.cullingMask, layer = 0; while (layer < 31 && (seen >> layer & 1) == 0) layer++; if (_host.layer != layer) _host.layer = layer;
                turf.Mesh(_at, _rgb, _a, _tri, .06); int n = _a.Count; if (n == 0) { _host.SetActive(false); return true; }
                var at = new Vector3[n]; var ink = new Color[n];
                for (int i = 0; i < n; i++)
                {
                    pitch.Place(_at[i * 2], _at[i * 2 + 1], Lift, out double x, out double y, out double z); at[i] = new Vector3 { x = (float)x, y = (float)y, z = (float)z }; int c = _rgb[i];
                    ink[i] = new Color { r = Light(c >> 16 & 255), g = Light(c >> 8 & 255), b = Light(c & 255), a = _a[i] };
                }
                _mesh.Clear(); _mesh.vertices = at; _mesh.colors = ink; _mesh.triangles = _tri.ToArray(); _mesh.RecalculateBounds(); _host.SetActive(true);   // sheet-new-v1: only with its own picture on it, never with the one before
                return true;
            }
            catch (Exception e) { _failed = true; Plugin.L.LogWarning("[cast] sheet: " + e.GetBaseException().Message); Drop(); return false; }
        }
        private float Light(int v) { float f = v / 255f; return _linear ? f * f * (f * .305306f + .682171f) + f * .012523f : f; }
        internal void Hide() { if (double.IsNaN(_last)) return; _last = double.NaN; try { if (_host != null) _host.SetActive(false); } catch (Exception) { } }
        internal void Drop()
        {
            try { if (_host != null) UnityEngine.Object.Destroy(_host); if (_mesh != null) UnityEngine.Object.Destroy(_mesh); if (_paint != null) UnityEngine.Object.Destroy(_paint); } catch (Exception) { }
            _host = null; _mesh = null; _paint = null; _out = null; _last = double.NaN;
        }
    }
}
