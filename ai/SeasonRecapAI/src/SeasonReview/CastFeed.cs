using System;
using System.Collections.Generic;
using UnityEngine;

namespace SeasonReview
{
    // laliga-cast-v1: where the men and the ball are and how FM's camera looks at them, for the broadcast graphics (ReportPanel.InFmCast).
    // Four looks a second, only while one of those graphics is switched on and our match is live. Read only: nothing in the game is changed.
    // The 2D picture (Match2DSimulation) gives the places, the 3D playback (MatchPlaybackController) the same men in its world; together they say
    // where a place of the pitch is in the world, and the camera says where that is on the screen. Seen in code only: until the ball has stood
    // inside the picture for a while Ready stays false, and the graphics are drawn on a small flat pitch instead.
    internal sealed class CastFeed
    {
        internal const double StepMs = 250;
        internal readonly CastMath.Ring Ring = new();
        internal readonly CastMath.Fit Fit = new(), Pitch = new();   // Pitch: the average of the good looks
        internal bool Hold;   // something lies on the grass
        private Vector3 _eyeAt; private bool _eyeKnown;
        private readonly int[] _entity = new int[CastMath.Look.Most], _index = new int[CastMath.Look.Most];
        private readonly double[] _px = new double[CastMath.Look.Most], _py = new double[CastMath.Look.Most];
        private readonly double[] _world = new double[CastMath.Look.Most * 3];
        private readonly CastKits _kits = new(); private readonly long[] _shirt = new long[CastMath.Look.Most]; private int _listUs, _listThem;
        private FM.Match.Simulation.Match2DSimulation _sim;
        private FM.Match.MatchPlaybackController _ctl;
        private FM.Match.Match _match;
        private Camera _cam;
        private DateTime _next, _nextFind, _nextCam, _quietUntil, _nextCtl;
        private int _misses, _fails, _said, _camera, _finds, _men, _known, _strange;
        private bool _turned, _started, _cut; private int _cuts;
        private double _seen, _last = double.NaN, _us, _them, _left, _right;
        private long _movedAt;
        private Matrix4x4 _view; private Rect _port; private float _w, _h;

        /// <summary>The camera is known and has been looking at the ball.</summary>
        internal bool Ready => Fit.Good && _cam != null && _seen > .6;
        /// <summary>Where the pitch lies on the screen is known, also while a replay runs and the men say nothing.</summary>
        internal bool Laid => Pitch.Settled && _cam != null;
        /// <summary>Changes when the picture jumps: another camera, or the same one suddenly elsewhere.</summary>
        internal int Cuts { get; private set; }
        internal Camera Lens => _cam;
        /// <summary>FM draws the stadium, not the flat picture behind its dressing room.</summary>
        internal bool Stadium => _cam != null;
        /// <summary>Seconds until FM leaves the clip it plays now (four slices a second); -1 = not known.</summary>
        internal double ClipLeft() => ClipLeft(out _);
        /// <summary>start: where the clip begins that FM has chosen, also when it does not run yet or no more; -1 = not known.</summary>
        internal double ClipLeft(out int start)
        {
            start = -1;
            try
            {
                if (_match == null || _match.WasCollected || !Alive()) return -1;   // the picture is gone (the break, the end): nothing of the match is asked any more
                int now = _match.CurrentTimeSlice; var clip = _match.m_highlightTimes; int end = clip.ChosenHighlightEndTimeSlice; start = clip.ChosenHighlightStartTimeSlice;
                return start <= now && now < end ? (end - now) / 4d : -1;
            }
            catch (Exception) { _match = null; return -1; }
        }
        internal int Slice => SliceNow();
        /// <summary>Nobody else watches this match with us.</summary>
        internal bool Alone { get { try { return _ctl != null && !_ctl.WasCollected && !_ctl.IsMultiplayerMatch; } catch (Exception) { return false; } } }
        internal bool Moving => Environment.TickCount64 - _movedAt < 1200;
        internal int Camera => _camera;   // changes with every cut to another camera
        /// <summary>+1 = we attack towards x = 105, −1 = towards 0, 0 = not known.</summary>
        internal int Attack => Math.Abs(_us - _them) < 2.5 ? 0 : _us < _them ? 1 : -1;
        /// <summary>+1 = our left side is at y = 0, −1 = at y = 68, 0 = not known.</summary>
        internal int LeftLow => _left == 0 || _right == 0 || Math.Abs(_left - _right) < 6 ? 0 : _left < _right ? 1 : -1;

        internal void Reset()
        {
            _sim = null; _ctl = null; _match = null; _cam = null; _started = false; _misses = _said = _cuts = _finds = _men = _known = _strange = 0; _nextFind = _nextCtl = DateTime.MinValue; _last = double.NaN;
            _kits.Clear(); _names.Clear(); _named = false; _nameTries = 0; _bodies.Clear(); _nextBodies = 0; Turned();
        }

        private void Turned() { Ring.Clear(); Fit.Off = double.MaxValue; Pitch.Forget(); _seen = 0; _us = _them = _left = _right = 0; }

        /// <summary>Every frame while a graphic that needs the pitch is on. laneOf: our man's side of the pitch by his number.</summary>
        internal void Tick(DateTime now, LiveMatch.Detail match, Func<int, int?> laneOf)
        {
            if (now < _next || now < _quietUntil) return;
            _next = now.AddMilliseconds(StepMs);
            try
            {
                if (!Alive())
                {
                    _sim = null; _ctl = null;
                    if (now < _nextFind) return;
                    // Searching the scene is the dear step: after misses it waits longer (2 → 16 s), as PitchFeed does.
                    _nextFind = now.AddSeconds(Math.Min(16, 2 << Math.Min(3, _misses)));
                    _sim = UnityEngine.Object.FindObjectOfType<FM.Match.Simulation.Match2DSimulation>();
                    if (_sim == null) { _misses++; return; }
                    FindMatch(now);
                    _misses = 0;
                    return;   // the search was enough for this frame
                }
                if ((_ctl == null || _match == null) && now >= _nextCtl) { FindMatch(now); return; }   // the flat picture can be there before the 3D one
                if (now >= _nextCam) { _nextCam = now.AddSeconds(1); PickCamera(); }
                Sample(match, laneOf);
                _fails = 0;
            }
            catch (Exception e)
            {
                _sim = null; _cam = null; _seen = 0;
                if (++_fails >= 5) { _quietUntil = now.AddSeconds(20); _fails = 0; }
                if (_said++ < 5) Plugin.L.LogWarning("[cast] pitch read failed: " + e.GetBaseException().Message);
            }
        }

        private void FindMatch(DateTime now)
        {
            _nextCtl = now.AddSeconds(Math.Min(16, 2 << Math.Min(3, _finds++)));
            if (_ctl == null) _ctl = UnityEngine.Object.FindObjectOfType<FM.Match.MatchPlaybackController>();
            if (_match == null) _match = UnityEngine.Object.FindObjectOfType<FM.Match.Match>();
        }

        /// <summary>For the log: what is known, and what is still waited for.</summary>
        internal string State()
        {
            int a = 0, b = 0, c = 0; if (Ring.Back(0) is { } l) for (int i = 0; i < l.Men; i++) { if (l.Side[i] == 1) a++; else if (l.Side[i] == 2) b++; else c++; }
            return FormattableString.Invariant($"picture {_sim != null}, 3D {_ctl != null}, match {_match != null}, camera {_cam != null}, moving {Moving}, laid {Laid}, off {(Fit.Off > 999 ? -1 : Fit.Off):0.00} m, men us {a} them {b} unknown {c}, placed {_men} of {_known} (strange {_strange}), attack {Attack} ({_us:0.0} / {_them:0.0}), listed us {_listUs} them {_listThem}, shirts{_kits.Say()}");
        }

        private bool Alive() { try { return _sim != null && !_sim.WasCollected && _sim.isActiveAndEnabled; } catch (Exception) { return false; } }

        private void Sample(LiveMatch.Detail match, Func<int, int?> laneOf)
        {
            var data = _sim.m_data; var men = data?.Players; var ball = data?.Ball;
            if (men == null || men.Count == 0 || ball == null) return;
            bool turned = _turned;
            try { turned = _sim.IsReverse(); } catch (Exception) { }
            if (_started && turned != _turned) Turned();   // the other half: the picture is turned round, older places say nothing now
            _turned = turned; _started = true;
            var look = Ring.Next(); int n = 0; double sum = 0;
            for (int i = 0; i < men.Count && n < CastMath.Look.Most; i++)
            {
                var p = men[i];
                if (p == null || p.IsSubstitute) continue;
                var at = p.Position; int no = p.ShirtNumber;
                look.X[n] = at.x * CastMath.Length; look.Y[n] = at.y * CastMath.Width; look.No[n] = no;
                _shirt[n] = (long)Rgb(p.PrimaryColour) << 24 | (uint)Rgb(p.TextColour);
                _index[n] = i; _entity[n] = p.EntityIndex; sum += at.x * (i + 3) + at.y * (i + 7); n++;
            }
            SetSides(look, n, match);
            var b = ball.Position; look.BallX = b.x * CastMath.Length; look.BallY = b.y * CastMath.Width; look.Men = n; look.Ms = Environment.TickCount64; look.Slice = SliceNow();
            sum += b.x * 101 + b.y * 211;
            if (sum.Equals(_last)) return;   // the picture stands still: the looks before it stay the newest
            _last = sum; _movedAt = look.Ms;
            Ring.Take();
            if (look.Cut && !_cut && _cuts++ < 6 && Ring.Back(1) is { } old)
                Plugin.L.LogInfo(FormattableString.Invariant($"[cast] another moment of the match: {look.Ms - old.Ms} ms, clock {old.Slice} → {look.Slice}, ball {old.BallX:0},{old.BallY:0} → {look.BallX:0},{look.BallY:0}"));
            _cut = look.Cut;
            Learn(look, laneOf);
            if (_ctl == null) return;
            int known = _ctl.EntityCount, set = 0;
            for (int i = 0; i < n; i++)
            {
                if (_entity[i] < 0 || _entity[i] >= known) continue;   // not in the 3D picture: the others say it without this one
                var at = _ctl.GetEntityWorldTransform(_entity[i]).pos; _px[set] = look.X[i]; _py[set] = look.Y[i];
                _world[set * 3] = at.x; _world[set * 3 + 1] = at.y; _world[set * 3 + 2] = at.z; set++;
            }
            _men = set; _known = known; _strange = n - set;
            bool good = Fit.Solve(_px, _py, _world, set), inside = false; if (good) Pitch.Take(Fit, Hold);
            if (good && _cam != null && Aim(1f, 1f) && Spot(look.BallX, look.BallY, 0, out var spot)) inside = spot.x is > -.05f and < 1.05f && spot.y is > -.05f and < 1.05f;
            bool was = Ready;
            _seen = _seen * .88 + (inside ? .12 : 0);
            if (Ready != was && _said < 12)
            {
                _said++;
                Plugin.L.LogInfo(FormattableString.Invariant($"[cast] camera {(Ready ? "followed" : "lost")}: {(_cam != null ? _cam.name : "none")}, men {n}, off {Fit.Off:0.00} m, ball in view {_seen:0.00}"));
            }
        }

        private int SliceNow() { try { return _match == null || _match.WasCollected ? -1 : _match.CurrentTimeSlice; } catch (Exception) { return -1; } }

        // Which side each man is on: by his shirt, and the shirts by the numbers of the men who play (CastKits).
        private void SetSides(CastMath.Look look, int n, LiveMatch.Detail match)
        {
            var us = match.mineHome ? match.hMen : match.aMen; var them = match.mineHome ? match.aMen : match.hMen; _listUs = Listed(us); _listThem = Listed(them);
            if (_kits.Stuck && !_named) ReadNames(n);
            if (!_kits.Done && _listUs + _listThem > 0) { for (int i = 0; i < n; i++) _kits.See(_shirt[i], Wears(us, look.No[i], _entity[i]), Wears(them, look.No[i], _entity[i])); _kits.Settle(ShirtOf(match, true), ShirtOf(match, false)); }
            for (int i = 0; i < n; i++) look.Side[i] = _kits.Side(_shirt[i], Wears(us, look.No[i], _entity[i]), Wears(them, look.No[i], _entity[i]));
        }
        private static int Rgb(Color c) => (int)(c.r * 255f + .5f) << 16 | (int)(c.g * 255f + .5f) << 8 | (int)(c.b * 255f + .5f);
        private static int Listed(List<LiveMatch.Man> men) { int n = 0; if (men != null) foreach (var m in men) if (m?.no is > 0) n++; return n; }

        private static int ShirtOf(LiveMatch.Detail m, bool ours) { bool home = ours == m.mineHome; int kit = CastKits.Rgb(LiveMatch.HexColour(home ? m.HomeKit : m.AwayKit)); return kit >= 0 ? kit : CastKits.Rgb(LiveMatch.HexColour(home ? m.HomePrimary : m.AwayPrimary)); }

        // A man of this list has the number, and the name on his shirt where it was read and fits somebody at all.
        private bool Wears(List<LiveMatch.Man> men, int no, int entity)
        {
            if (men != null) foreach (var m in men) if (m?.no == no && m.off == null && m.gone != true) return !_names.TryGetValue(entity, out string name) || CastKits.Named(name, m.name);
            return false;
        }

        // The names on the shirts in the 3D picture. Only when the numbers say nothing (a friendly: both teams 1 to 11), once in a match; it costs one search of the scene.
        private readonly Dictionary<int, string> _names = new(); private bool _named; private int _nameTries;
        private void ReadNames(int men)
        {
            if (_ctl == null || Environment.TickCount64 < _nextBodies) return; _named = ++_nameTries >= 3;
            try
            {
                FindBodies(); string say = "";
                foreach (var (entity, body) in _bodies) { string name = $"{body.Man.ShirtName}"; if (name.Trim().Length > 1) _names[entity] = name; if (say.Length < 900) say += $" {entity}:{body.Man.TeamID}/{body.Man.ShirtNumber} {name},"; }
                if (_names.Count >= 8) _named = true;
                Plugin.L.LogInfo($"[cast] the numbers do not tell the teams apart, names on the shirts ({_names.Count} of {men}):{say}");
            }
            catch (Exception e) { _named = true; _names.Clear(); Plugin.L.LogWarning("[cast] names on the shirts: " + e.GetBaseException().Message); }
        }

        // Slowly, over about ten seconds: which goal we attack and which touchline is our left.
        private void Learn(CastMath.Look l, Func<int, int?> laneOf)
        {
            double us = 0, them = 0, left = 0, right = 0; int a = 0, b = 0, c = 0, d = 0;
            for (int i = 0; i < l.Men; i++)
            {
                if (l.Side[i] == 1)
                {
                    us += l.X[i]; a++;
                    switch (laneOf(l.No[i])) { case -1: left += l.Y[i]; c++; break; case 1: right += l.Y[i]; d++; break; }
                }
                else if (l.Side[i] == 2) { them += l.X[i]; b++; }
            }
            static double Slow(double was, double now) => was == 0 ? now : was * .97 + now * .03;
            if (a >= 6 && b >= 6) { _us = Slow(_us, us / a); _them = Slow(_them, them / b); }
            if (c > 0 && d > 0) { _left = Slow(_left, left / c); _right = Slow(_right, right / d); }
        }

        /// <summary>Where one man of the newest look is in this very frame.</summary>
        internal bool Now(int side, int no, out double x, out double y)
        {
            x = y = 0;
            var l = Ring.Back(0);
            if (l == null || !Alive()) return false;
            for (int i = 0; i < l.Men; i++)
            {
                if (l.Side[i] != side || l.No[i] != no) continue;
                var men = _sim.m_data?.Players;
                if (men == null || _index[i] >= men.Count || men[_index[i]] is not { } p || p.ShirtNumber != no) return false;
                var at = p.Position; x = at.x * CastMath.Length; y = at.y * CastMath.Width;
                if ((Fit.Good || Pitch.Settled) && Drawn(_entity[i], x, y, out double bx, out double by)) { x = bx; y = by; }
                return true;
            }
            return false;
        }

        // ---- the drawn men ----

        // cast-fix-v1 (PC 12-26: the ring stood 1 to 2 m before the feet): the places above are where the match has a man, his body on the screen is
        // moved by its own animation. So a ring goes under the hips of the body FM draws. Not found, or far away = the place of the match, as before.
        private sealed class Body { internal FM.Match.Player Man; internal Transform Hip; internal int Tries; }
        private readonly Dictionary<int, Body> _bodies = new();
        private long _nextBodies;

        private bool Drawn(int entity, double sx, double sy, out double x, out double y)
        {
            x = y = 0;
            try
            {
                if (!_bodies.TryGetValue(entity, out var body) || body.Man == null)
                {
                    FindBodies();
                    if (!_bodies.TryGetValue(entity, out body) || body.Man == null) return false;
                }
                if (body.Hip == null && body.Tries < 40) { body.Tries++; body.Hip = HipOf(body.Man); }
                var at = body.Hip != null ? body.Hip.position : body.Man.transform.position;
                if (!(Pitch.Settled ? Pitch : Fit).Back(at.x, at.y, at.z, out x, out y)) return false;
                double off = Math.Sqrt((x - sx) * (x - sx) + (y - sy) * (y - sy));
                if (_told < 6 && Environment.TickCount64 > _nextTold)
                {
                    _told++; _nextTold = Environment.TickCount64 + 2000;
                    var root = body.Man.transform.position; Fit.Back(root.x, root.y, root.z, out double rx, out double ry);
                    Plugin.L.LogInfo(FormattableString.Invariant($"[cast] body {entity}: match {sx:0.0},{sy:0.0} · root {rx:0.0},{ry:0.0} · {(body.Hip != null ? body.Hip.name : "no hip")} {x:0.0},{y:0.0}"));
                }
                return off < 5;
            }
            catch (Exception e)
            {
                _bodies.Clear(); _nextBodies = Environment.TickCount64 + 20000;
                if (_said++ < 5) Plugin.L.LogWarning("[cast] body read failed: " + e.GetBaseException().Message);
                return false;
            }
        }
        private int _told; private long _nextTold;

        // One search of the scene, when a man is asked for whom we have no body: at most every ten seconds.
        private void FindBodies()
        {
            long now = Environment.TickCount64;
            if (now < _nextBodies) return;
            _nextBodies = now + 10000; _bodies.Clear();
            var all = UnityEngine.Object.FindObjectsOfType<FM.Match.Player>();
            for (int i = 0; all != null && i < all.Length; i++)
                if (all[i] is { } man && man != null) _bodies[man.EntityIndex] = new Body { Man = man };
        }

        private Transform HipOf(FM.Match.Player man)
        {
            var bones = man.Visuals3D?.m_registeredBones;
            if (bones == null || bones.Length == 0) return null;
            for (int i = 0; i < bones.Length; i++)
                if (bones[i] is { } bone && bone != null && bone.name is { } name && (name.Contains("hip", StringComparison.OrdinalIgnoreCase) || name.Contains("pelvis", StringComparison.OrdinalIgnoreCase))) return bone;
            if (_told == 0)
            {
                var names = new List<string>(); for (int i = 0; i < bones.Length && i < 12; i++) names.Add(bones[i] != null ? bones[i].name : "-");
                Plugin.L.LogInfo("[cast] no hip among the bones: " + string.Join(", ", names));
            }
            return null;
        }

        // ---- the camera ----

        private void PickCamera()
        {
            Camera best = null; float top = float.MinValue;
            var all = UnityEngine.Camera.allCameras;
            for (int i = 0; all != null && i < all.Length; i++)
            {
                var c = all[i];
                if (c == null || !c.isActiveAndEnabled || c.orthographic || c.pixelHeight < 200) continue;
                float rank = c.depth + (c.targetTexture == null ? 1000f : 0f);   // one that draws straight to the screen first
                if (rank > top) { top = rank; best = c; }
            }
            if (best != null && _cam != null && best.GetInstanceID() == _cam.GetInstanceID()) return;
            _cam = best; _camera++; Cuts++; _eyeKnown = false; _seen *= .5;
            if (_said >= 12) return;
            _said++;
            for (int i = 0; all != null && i < all.Length; i++)
                if (all[i] is { } c) Plugin.L.LogInfo(FormattableString.Invariant($"[cast] camera {c.name}: depth {c.depth}, {c.pixelWidth}x{c.pixelHeight}, flat {c.orthographic}, texture {c.targetTexture != null}{(best != null && c.GetInstanceID() == best.GetInstanceID() ? " ← used" : "")}"));
        }

        /// <summary>Reads the camera once; Spot then answers for this frame. w, h = the size of what is drawn on.</summary>
        internal bool Aim(float w, float h)
        {
            try
            {
                if (_cam == null) return false;
                var p = _cam.projectionMatrix; var v = _cam.worldToCameraMatrix;
                _port = _cam.rect; _w = w; _h = h;
                // Only the three rows that give a place on the screen; plain numbers, so no call into the engine for each point.
                _view.m00 = p.m00 * v.m00 + p.m01 * v.m10 + p.m02 * v.m20 + p.m03 * v.m30; _view.m01 = p.m00 * v.m01 + p.m01 * v.m11 + p.m02 * v.m21 + p.m03 * v.m31;
                _view.m02 = p.m00 * v.m02 + p.m01 * v.m12 + p.m02 * v.m22 + p.m03 * v.m32; _view.m03 = p.m00 * v.m03 + p.m01 * v.m13 + p.m02 * v.m23 + p.m03 * v.m33;
                _view.m10 = p.m10 * v.m00 + p.m11 * v.m10 + p.m12 * v.m20 + p.m13 * v.m30; _view.m11 = p.m10 * v.m01 + p.m11 * v.m11 + p.m12 * v.m21 + p.m13 * v.m31;
                _view.m12 = p.m10 * v.m02 + p.m11 * v.m12 + p.m12 * v.m22 + p.m13 * v.m32; _view.m13 = p.m10 * v.m03 + p.m11 * v.m13 + p.m12 * v.m23 + p.m13 * v.m33;
                _view.m30 = p.m30 * v.m00 + p.m31 * v.m10 + p.m32 * v.m20 + p.m33 * v.m30; _view.m31 = p.m30 * v.m01 + p.m31 * v.m11 + p.m32 * v.m21 + p.m33 * v.m31;
                _view.m32 = p.m30 * v.m02 + p.m31 * v.m12 + p.m32 * v.m22 + p.m33 * v.m32; _view.m33 = p.m30 * v.m03 + p.m31 * v.m13 + p.m32 * v.m23 + p.m33 * v.m33;
                var at = new Vector3 { x = -(v.m00 * v.m03 + v.m10 * v.m13 + v.m20 * v.m23), y = -(v.m01 * v.m03 + v.m11 * v.m13 + v.m21 * v.m23), z = -(v.m02 * v.m03 + v.m12 * v.m13 + v.m22 * v.m23) };
                float jump = Math.Abs(at.x - _eyeAt.x) + Math.Abs(at.y - _eyeAt.y) + Math.Abs(at.z - _eyeAt.z); if (_eyeKnown && jump > 6f) Cuts++;
                _eyeAt = at; _eyeKnown = true;
                return true;
            }
            catch (Exception) { _cam = null; return false; }
        }

        /// <summary>A place of the pitch (metres, and metres above the grass) on the screen. False = behind the camera.</summary>
        internal bool Spot(double x, double y, double high, out Vector2 at)
        {
            (Pitch.Settled ? Pitch : Fit).Place(x, y, high, out double wx, out double wy, out double wz);
            double w = _view.m30 * wx + _view.m31 * wy + _view.m32 * wz + _view.m33;
            if (!(w > .05)) { at = default; return false; }
            double sx = (_view.m00 * wx + _view.m01 * wy + _view.m02 * wz + _view.m03) / w * .5 + .5, sy = (_view.m10 * wx + _view.m11 * wy + _view.m12 * wz + _view.m13) / w * .5 + .5;
            at = new Vector2((float)(_port.x + sx * _port.width) * _w, (float)(1 - _port.y - sy * _port.height) * _h);
            return Math.Abs(at.x) < _w * 6 && Math.Abs(at.y) < _h * 6;
        }
    }
}
