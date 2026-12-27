using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.SceneManagement;

namespace SeasonReview
{
    /// <summary>
    /// goal-film-v1 (jacob 12-28 "영상으로나오던지"): our goal as a film of FM's own 3D view, from about five seconds before the ball goes in to
    /// two after. Only while the highlight is moving and the ball is in the half we attack, the match camera draws 14 small pictures a second into a ring that
    /// stays on the graphics card; nothing is read back until a goal. Then the ring is read without waiting for the card, one picture at a time, and
    /// written on a worker (GoalPhotos.SaveFilm). The page turns it into an mp4 after the match. Off by itself when it costs the game frames.
    /// </summary>
    internal static class GoalFilm
    {
        private const int W = 960, H = 540, Slots = 72, StepMs = 70, AfterMs = 2200, GapMs = 700, SettleMs = 600, RestMs = 3000, FreshMs = 300;
        /// <summary>The page's switch (설정 › 경기 중 › 골 장면 영상).</summary>
        internal static volatile bool On;
        private static bool _off, _ready;
        private static readonly Stopwatch Clock = Stopwatch.StartNew();
        private static readonly Queue<(RenderTexture Picture, long At)> Ring = new();   // oldest first
        private static readonly Stack<RenderTexture> Free = new();
        private static long _rollTo, _movesTo, _next, _last, _endAt, _goalAt;
        private static string _name;
        private static bool _asked;
        private static AsyncGPUReadbackRequest _ask;
        private static (RenderTexture Picture, long At) _reading;
        private static List<(int Ms, byte[] Jpg)> _film;
        private static long _first;
        private static Task _work = Task.CompletedTask;
        private static int _waiting;
        // film-calm-v1 (PC 12-28 07:14, FM went down as half-time opened, "Render Graph Execution error" while one camera was drawn by itself): only the camera of the moving match draws, never one FM
        // has just put up; nothing is drawn while FM's team report is open, and the pictures are given back later, two a frame.
        private static int _eye, _scenes; private static long _eyeAt, _giveAt, _sceneAt, _freshTo;
        // What it costs: the game's own frame time with and without the camera drawing twice.
        private static double _with, _without, _draw; private static int _withN, _withoutN, _drawn;

        /// <summary>Something is left to read or to give back; the behaviour then calls Idle after the match too.</summary>
        internal static bool Busy => _name != null || _asked || Ring.Count > 0 || Free.Count > 0;

        /// <summary>Four times a second while the match picture moves; ours = the ball is in the half we attack.</summary>
        internal static void Near(bool ours)
        {
            long now = Clock.ElapsedMilliseconds;
            _movesTo = now + 600; _freshTo = now + FreshMs;   // read four times a second
            if (ours) _rollTo = now + 600;
        }

        /// <summary>The ball is in the net: what the ring holds is kept, and two more seconds are added.</summary>
        internal static void Goal(string name)
        {
            if (_off || !On || name == null || _name != null || Ring.Count < 10) return;
            _goalAt = Clock.ElapsedMilliseconds;
            _name = name; _endAt = _goalAt + AfterMs; _film = new List<(int, byte[])>(Slots * 2); _first = Ring.Peek().At;
        }

        internal static void Tick()
        {
            if (_off) { if (Busy) Give(); return; }
            try
            {
                long now = Clock.ElapsedMilliseconds;
                if (!On && _name == null) { if (Busy) Give(); return; }
                _giveAt = now + RestMs;
                if (PanelWatch.TeamReport) { _rollTo = 0; if (_name != null && _endAt > now) _endAt = now; }
                bool roll = now < _freshTo && now < (_name != null ? _endAt : _rollTo);
                Weigh(now, roll);
                if (_off) return;
                if (roll && now >= _next) { _next = now + StepMs; Shoot(now); }
                if (_name != null) Drain(now);
            }
            catch (Exception e) { Quit(e.GetType().Name + ": " + e.Message); }
        }

        /// <summary>No match on: finish the last goal, then give the graphics memory back.</summary>
        internal static void Idle()
        {
            try { _endAt = 0; if (_name != null && !_off) Drain(Clock.ElapsedMilliseconds); else Give(); }
            catch (Exception e) { Quit(e.GetType().Name + ": " + e.Message); }
        }

        private static void Shoot(long now)
        {
            if (!_ready)
            {
                if (!SystemInfo.supportsAsyncGPUReadback || SystemInfo.graphicsMemorySize < 5500) { Quit($"this graphics card is left alone ({SystemInfo.graphicsMemorySize} MB)"); return; }
                _ready = true;
            }
            if (_name == null && now - _last > GapMs) while (Ring.Count > 0) Free.Push(Ring.Dequeue().Picture);   // another highlight: not part of this move
            var cam = GoalShot.Eye();
            if (cam == null) { _eye = 0; return; }   // the 2D view
            if (!Calm(cam, now)) return;
            if (cam.GetInstanceID() is var id && id != _eye) { _eye = id; _eyeAt = now; }
            if (now - _eyeAt < SettleMs) return;   // a camera FM has just put up
            RenderTexture slot;
            if (Free.Count > 0) slot = Free.Pop();
            else if (Ring.Count + (_asked ? 1 : 0) < Slots) { slot = new RenderTexture(W, H, 0, RenderTextureFormat.ARGB32, RenderTextureReadWrite.sRGB) { hideFlags = HideFlags.HideAndDontSave }; slot.Create(); }
            else if (_name == null) slot = Ring.Dequeue().Picture;
            else return;   // the card is behind: one picture less
            long start = Stopwatch.GetTimestamp();
            var view = RenderTexture.GetTemporary(W, H, 24, RenderTextureFormat.ARGB32, RenderTextureReadWrite.sRGB);
            var before = cam.targetTexture;
            try { cam.targetTexture = view; cam.Render(); Graphics.CopyTexture(view, slot); }
            finally { cam.targetTexture = before; RenderTexture.ReleaseTemporary(view); }
            _draw += (Stopwatch.GetTimestamp() - start) * 1000.0 / Stopwatch.Frequency; _drawn++;
            Ring.Enqueue((slot, now)); _last = now;
        }

        // FM is not putting a scene up or taking one away (the dressing room, the next highlight's stadium), and draws this camera itself.
        private static bool Calm(Camera cam, long now)
        {
            int count = SceneManager.sceneCount; bool whole = cam.gameObject.scene.isLoaded;
            for (int i = 0; whole && i < count; i++) whole = SceneManager.GetSceneAt(i).isLoaded;
            if (!whole || count != _scenes) { _scenes = count; _sceneAt = now; }
            return now - _sceneAt >= SettleMs;
        }

        // The data of a finished request lives for one frame, so this is asked every frame.
        private static void Drain(long now)
        {
            if (_asked)
            {
                if (!_ask.done) return;
                _asked = false;
                if (!_ask.hasError && _ask.layerDataSize >= W * H * 4)
                {
                    var rows = System.Buffers.ArrayPool<byte>.Shared.Rent(W * H * 4);
                    Marshal.Copy(_ask.GetDataRaw(0), rows, 0, W * H * 4);
                    int at = (int)(_reading.At - _first); var film = _film;
                    Interlocked.Increment(ref _waiting);
                    _work = _work.ContinueWith(_ =>
                    {
                        try { film.Add((at, JpegWriter.Encode(rows, W, H, 82, flip: true))); }
                        finally { System.Buffers.ArrayPool<byte>.Shared.Return(rows); Interlocked.Decrement(ref _waiting); }
                    }, TaskScheduler.Default);
                }
                Free.Push(_reading.Picture); _reading = default;
            }
            if (Volatile.Read(ref _waiting) > 4) return;   // the worker first
            if (Ring.Count > 0)
            {
                _reading = Ring.Dequeue();
                _ask = AsyncGPUReadback.Request(_reading.Picture, 0, TextureFormat.RGBA32, null);
                _asked = true;
                return;
            }
            if (now < _endAt) return;
            string name = _name; int goal = (int)(_goalAt - _first); var all = _film; var log = Plugin.L; string cost = Cost();
            _name = null; _film = null; _last = 0;
            _work = _work.ContinueWith(_ =>
            {
                int size = GoalPhotos.SaveFilm(name, all, W, H, goal);
                log.LogInfo(FormattableString.Invariant($"[goal-film] {all.Count} pictures, {(size > 0 ? size / 1024 + " KB" : "not kept")}, goal at {goal / 1000.0:0.0} s; {cost}"));
            }, TaskScheduler.Default);
        }

        private static string Cost() => FormattableString.Invariant($"drawing {(_drawn > 0 ? _draw / _drawn : 0):0.0} ms each, frame {(_withN > 0 ? _with / _withN : 0):0.00} ms with ({_withN}), {(_withoutN > 0 ? _without / _withoutN : 0):0.00} ms without ({_withoutN})");

        private static void Weigh(long now, bool roll)
        {
            if (now > _movesTo) return;   // only the moving 3D picture is compared
            double frame = Time.unscaledDeltaTime * 1000.0;
            if (frame > 100) return;      // a loading hitch belongs to neither
            if (roll) { _with += frame; _withN++; } else { _without += frame; _withoutN++; }
            if (_withN < 3000 || _withoutN < 3000 || _withN % 500 != 0) return;
            double with = _with / _withN, without = _without / _withoutN;
            if (with > without * 1.15 && with > 12) Quit("it slows FM down here; " + Cost());
        }

        // Three seconds after the last use, two pictures a frame, and never one the card is still reading.
        private static void Give()
        {
            try
            {
                if (_asked)
                {
                    if (!_ask.done) return;
                    _asked = false; Free.Push(_reading.Picture); _reading = default;
                }
                if (Clock.ElapsedMilliseconds < _giveAt) return;
                for (int i = 0; i < 2 && Ring.Count + Free.Count > 0; i++)
                {
                    var picture = Free.Count > 0 ? Free.Pop() : Ring.Dequeue().Picture;
                    if (picture != null) { picture.Release(); UnityEngine.Object.Destroy(picture); }
                }
                if (Busy) return;
                if (_drawn > 0) Plugin.L.LogInfo("[goal-film] match over; " + Cost());
                _with = _without = _draw = 0; _withN = _withoutN = _drawn = 0; _eye = 0;
            }
            catch (Exception) { _asked = false; _reading = default; Ring.Clear(); Free.Clear(); }
        }

        private static void Quit(string why)
        {
            _off = true;   // until FM starts again; the picture and the 2D replay go on
            Plugin.L.LogWarning("[goal-film] off: " + why);
            _name = null; _film = null; _giveAt = Clock.ElapsedMilliseconds + RestMs;   // Give takes the pictures back
        }
    }
}
