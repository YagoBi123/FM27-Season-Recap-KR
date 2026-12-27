using System;
using System.Collections.Generic;
using System.Diagnostics;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.Rendering;
using Capture = Il2CppSystem.Action<UnityEngine.Rendering.RenderTargetIdentifier, UnityEngine.Rendering.CommandBuffer>;

namespace SeasonReview
{
    /// <summary>
    /// match-eye-v1 (PC 12-28 07:14: FM went down when the match camera was made to draw once more while FM was taking the stadium away). The camera is
    /// never asked to draw. FM's renderer has a place where a finished camera picture can be copied, before FM's own menus and score and before
    /// anything of ours is laid over it (URP's CapturePass, CameraCaptureBridge). While someone wants pictures our copy hangs there; it runs inside
    /// FM's own frame, so when FM does not draw the match, nothing happens at all.
    /// </summary>
    internal static class MatchEye
    {
        private static Capture _copy;
        private static Camera _cam; private static int _id;
        private static bool _hung, _broken;
        private static long _until;
        private static readonly List<(RenderTexture To, int Ticket)> Want = new();   // a film picture and a photo at most
        private static int _ticket, _done;
        private static float _wide = 16f / 9f;
        private static readonly Stopwatch Clock = Stopwatch.StartNew();
        /// <summary>The longest a copy kept FM's frame waiting on our side, in ms.</summary>
        internal static double Cost { get; private set; }
        internal static bool Broken => _broken;

        /// <summary>The next picture FM draws with this camera goes into the texture. 0 = not possible now; else ask Done(ticket) in a later frame.</summary>
        internal static int Ask(Camera cam, RenderTexture to)
        {
            if (_broken || cam == null || to == null || Want.Count >= 2) return 0;
            try
            {
                if (!_hung || cam.GetInstanceID() != _id) { if (Want.Count > 0) return 0; Hang(cam); if (_broken) return 0; }
                _until = Clock.ElapsedMilliseconds + 400;
                _wide = cam.pixelHeight > 0 ? cam.pixelWidth / (float)cam.pixelHeight : 16f / 9f;
                Want.Add((to, ++_ticket));
                return _ticket;
            }
            catch (Exception e) { Break(e); return 0; }
        }

        internal static bool Done(int ticket) => _done >= ticket;

        /// <summary>The picture did not come (FM went to another screen): the texture is the asker's again.</summary>
        internal static void Forget(int ticket) => Want.RemoveAll(w => w.Ticket == ticket);

        internal static bool Hung => _hung;

        /// <summary>Every frame of a match, and after it until it has let go. Nothing hung = one comparison.</summary>
        internal static void Tick()
        {
            if (_hung && Want.Count == 0 && Clock.ElapsedMilliseconds > _until) LetGo();
        }

        internal static void LetGo()
        {
            Want.Clear();
            if (!_hung) return;
            _hung = false; _id = 0;
            try { CameraCaptureBridge.actionDict?.Remove(_cam); } catch (Exception e) { Break(e); }
            _cam = null;
        }

        // What CameraCaptureBridge.AddCaptureAction does; FM's build does not carry that method itself.
        private static void Hang(Camera cam)
        {
            LetGo();
            if (_broken) return;
            _copy ??= DelegateSupport.ConvertDelegate<Capture>(new Action<RenderTargetIdentifier, CommandBuffer>(Copy));
            var all = CameraCaptureBridge.actionDict ?? throw new InvalidOperationException("no capture list");
            var actions = new Il2CppSystem.Collections.Generic.HashSet<Capture>();
            actions.Add(_copy);
            var entry = new CameraCaptureBridge.CameraEntry(IL2CPP.il2cpp_object_new(Il2CppClassPointerStore<CameraCaptureBridge.CameraEntry>.NativeClassPtr))
            {
                actions = actions,
                cachedEnumerator = actions.Cast<Il2CppSystem.Collections.Generic.IEnumerable<Capture>>().GetEnumerator()
            };
            CameraCaptureBridge.enabled = true;
            all[cam] = entry;
            _cam = cam; _id = cam.GetInstanceID(); _hung = true;
        }

        // Called by FM's renderer while it draws. Must never throw.
        private static void Copy(RenderTargetIdentifier from, CommandBuffer cmd)
        {
            if (Want.Count == 0 || cmd == null) return;
            long start = Stopwatch.GetTimestamp();
            try
            {
                // The middle of the picture in the shape of the small one: a wide or a tall window is cut, not squeezed.
                foreach (var (to, ticket) in Want)
                {
                    if (to == null || !to.IsCreated()) continue;   // given back meanwhile: this ticket is never done
                    float small = to.width / (float)to.height, x = 1f, y = 1f;
                    if (_wide > small) x = small / _wide; else y = _wide / small;
                    cmd.Blit(from, new RenderTargetIdentifier(to), new Vector2(x, y), new Vector2((1f - x) / 2f, (1f - y) / 2f));
                    _done = ticket;
                }
                Want.Clear();
            }
            catch (Exception e) { Break(e); }
            Cost = Math.Max(Cost, (Stopwatch.GetTimestamp() - start) * 1000.0 / Stopwatch.Frequency);
        }

        private static void Break(Exception e)
        {
            if (_broken) return;
            _broken = true; Want.Clear();   // another FM build: no pictures and films, the 2D replay goes on
            Plugin.L.LogWarning("[match-eye] off: " + e.GetType().Name + ": " + e.Message);
            if (_hung) LetGo();
        }
    }
}
