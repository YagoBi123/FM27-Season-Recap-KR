using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using UnityEngine;

namespace SeasonReview
{
    /// <summary>
    /// goal-photo-v1: the picture FM's match camera has just drawn is copied small (MatchEye) at the moment our goal goes in. Only the camera's own view, so no
    /// overlay of ours, no menu and no score is on it. Nothing is shown and nothing in the game changes. The work is spread out: one frame copies,
    /// the graphics card gets a few frames to finish, then the picture is read in four strips, and the file is written on a worker. Main thread
    /// only up to that. Two slow pictures in a session (over 25 ms in one step) and it stays off until FM is started again.
    /// </summary>
    internal static class GoalShot
    {
        private const int W = 1280, H = 720, Strips = 4, Rest = 4;
        private const double Slow = 25;
        /// <summary>The page's switch (설정 › 경기 중 › 골 순간 사진).</summary>
        internal static volatile bool On;
        private static bool _off;
        private static int _slow, _taken, _strip, _wait, _ticket, _asked;
        private static string _name;
        private static RenderTexture _rt;
        private static Texture2D _cpu;
        private static byte[] _rows;
        private static double _draw, _read;

        /// <summary>The picture's name for the clip, or null when none is taken.</summary>
        internal static string Take(string match, string run, char side, string hs, string @as, string min)
        {
            if (_off || !On || _name != null) return null;
            string name = GoalPhotos.Name(match, run, side.ToString(), hs, @as, min);
            if (name == null) return null;
            long start = Stopwatch.GetTimestamp();
            try
            {
                var cam = Eye();
                if (cam == null) return null;   // the 2D view: the page draws the goal from its clip instead
                _rt = RenderTexture.GetTemporary(W, H, 24, RenderTextureFormat.ARGB32, RenderTextureReadWrite.sRGB);
                _ticket = MatchEye.Ask(cam, _rt); _asked = 0;
                if (_ticket == 0) { RenderTexture.ReleaseTemporary(_rt); _rt = null; return null; }
                _draw = Since(start); _read = 0; _strip = 0; _wait = Rest;
                _rows = new byte[W * H * 4];
                _name = name;
                GoalPhotos.Note(name, int.TryParse(side == 'h' ? hs : @as, out int ours) ? ours : 0);
                return name;
            }
            catch (Exception e) { Quit(e); return null; }
        }

        /// <summary>Every frame while our match is live; nothing to do = one comparison.</summary>
        internal static void Tick()
        {
            if (_name == null) return;
            if (_ticket != 0)
            {
                if (MatchEye.Done(_ticket)) _ticket = 0;
                else if (++_asked > 30) { MatchEye.Forget(_ticket); _ticket = 0; Free(); Plugin.L.LogInfo("[goal-photo] FM drew no match picture; none kept"); }
                return;
            }
            if (--_wait > 0) return;
            long start = Stopwatch.GetTimestamp();
            var active = RenderTexture.active;
            try
            {
                const int tall = H / Strips;
                if (_cpu == null) _cpu = new Texture2D(W, tall, TextureFormat.RGBA32, false);
                RenderTexture.active = _rt;
                _cpu.ReadPixels(new Rect(0, _strip * tall, W, tall), 0, 0, false);
                var pixels = _cpu.GetPixels32();
                if (pixels == null || pixels.Length < W * tall) throw new InvalidOperationException("no pixels");
                Marshal.Copy(IntPtr.Add(pixels.Pointer, 4 * IntPtr.Size), _rows, _strip * tall * W * 4, W * tall * 4);   // Il2Cpp array: 4 header words, then the bytes
                _read = Math.Max(_read, Since(start));
                _wait = 2;
                if (++_strip < Strips) return;
            }
            catch (Exception e) { Quit(e); return; }
            finally { RenderTexture.active = active; }
            string name = _name; var rows = _rows; double draw = _draw, read = _read;
            Free();
            if (Math.Max(draw, read) > Slow && ++_slow >= 2) { _off = true; Plugin.L.LogWarning("[goal-photo] off until FM starts again: too slow on this PC"); }
            int number = ++_taken; var log = Plugin.L;
            Task.Run(() =>
            {
                int size = GoalPhotos.Save(name, rows, W, H);
                log.LogInfo(FormattableString.Invariant($"[goal-photo] {number}: {(size > 0 ? size / 1024 + " KB" : "empty picture, not kept")}, drawing {draw:0.0} ms, reading {read:0.0} ms at most"));
            });
        }

        private static double Since(long start) => (Stopwatch.GetTimestamp() - start) * 1000.0 / Stopwatch.Frequency;

        // The camera that draws the 3D match straight to the screen, as the broadcast graphics pick it (CastFeed).
        internal static Camera Eye()
        {
            Camera best = null; float top = float.MinValue;
            var all = Camera.allCameras;
            for (int i = 0; all != null && i < all.Length; i++)
            {
                var c = all[i];
                if (c == null || !c.isActiveAndEnabled || c.orthographic || c.pixelHeight < 200) continue;
                float rank = c.depth + (c.targetTexture == null ? 1000f : 0f);
                if (rank > top) { top = rank; best = c; }
            }
            return best;
        }

        private static void Free()
        {
            _name = null; _rows = null;
            if (_rt != null) RenderTexture.ReleaseTemporary(_rt);
            _rt = null;
            if (_cpu != null) UnityEngine.Object.Destroy(_cpu);
            _cpu = null;
        }

        private static void Quit(Exception e)
        {
            _off = true;   // another FM build: the rest goes on without pictures
            Plugin.L.LogWarning("[goal-photo] off: " + e.GetType().Name + ": " + e.Message);
            try { Free(); } catch (Exception) { }
        }
    }
}
