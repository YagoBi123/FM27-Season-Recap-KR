using System;
using System.Runtime.InteropServices;
using UnityEngine;

namespace SeasonReview
{
    // under-chat-v1 (PC check 12-23: 선수 기록 was 따로, at a place saved long ago, and the fan chat window lay right on top of it):
    // the app's own windows float above FM, so a board under one is drawn but never seen. Every 3 s the two record boards look for such a window;
    // covered twice in a row, a board goes to its usual place. The saved place stays saved, and × or a drag is untouched.
    internal sealed partial class ReportPanel
    {
        private sealed class ChatCover { internal int At, Seen; internal bool Done; internal string Match; }
        private readonly ChatCover _ppCover = new(), _infoCover = new();
        private uint _yagobiPid, _otherPid;

        private void KeepFromUnder(ChatCover c, InFmMover mover, UnityEngine.UIElements.VisualElement box, string match)
        {
            if (c.Match != match) { c.Match = match; c.Done = false; c.Seen = 0; c.At = Environment.TickCount; }
            if (c.Done || !mover.HasCustomPos || mover.Placing || unchecked(Environment.TickCount - c.At) < 3000) return;
            c.At = Environment.TickCount;
            try
            {
                if (box == null || !GameHasFocus()) return;
                var b = box.worldBound; var all = box.panel?.visualTree?.worldBound ?? default;
                if (b.width < 2f || all.width < 100f) return;
                c.Seen = UnderAppWindow(b.x / all.width, b.y / all.height, b.width / all.width, b.height / all.height) ? c.Seen + 1 : 0;
                if (c.Seen < 2) return;
                c.Done = true; mover.StepOut();
                Plugin.L.LogInfo("[under-chat] " + mover.Id + " stood under an app window, back to its usual place");
            }
            catch (Exception e) { c.Done = true; Plugin.L.LogInfo("[under-chat] off for this match: " + e.GetType().Name); }
        }

        /// <summary>True when one of the app's windows covers at least three of five points of the box (shares of FM's picture).</summary>
        private bool UnderAppWindow(float x, float y, float w, float h)
        {
            var fm = GetForegroundWindow();
            if (fm == IntPtr.Zero || !GetClientRect(fm, out var area)) return false;
            var zero = new TbPoint(); if (!ClientToScreen(fm, ref zero)) return false;
            float sw = area.Right - area.Left, sh = area.Bottom - area.Top; if (sw < 200f || sh < 200f) return false;
            ReadOnlySpan<(float X, float Y)> spots = stackalloc[] { (.5f, .5f), (.2f, .25f), (.8f, .25f), (.2f, .75f), (.8f, .75f) };
            var window = fm;
            for (int i = 0; i < 60 && (window = GetWindow(window, 3 /* the next one above */)) != IntPtr.Zero; i++)
            {
                if (!IsWindowVisible(window) || !GetWindowRect(window, out var r)) continue;
                if ((float)(r.Right - r.Left) * (r.Bottom - r.Top) > sw * sh * .4f) continue;   // the app's own big window, or the see-through stage
                int hits = 0;
                foreach (var (px, py) in spots)
                {
                    float at = zero.X + (x + w * px) * sw, down = zero.Y + (y + h * py) * sh;
                    if (at >= r.Left && at < r.Right && down >= r.Top && down < r.Bottom) hits++;
                }
                if (hits < 3 || GetLayeredWindowAttributes(window, out _, out byte alpha, out uint how) && (how & 2) != 0 && alpha < 40) continue;   // hidden with FM's tactics screen
                GetWindowThreadProcessId(window, out var pid);
                if (IsYagobi(pid)) return true;
            }
            return false;
        }

        // web-clear-v1 (PC match 5, 12-23: with the 비서 as a web box, 경기 기록 stood under it at its usual place): the see-through stage window
        // shows only its pieces, as a window region. A piece that lies on the board for about ten seconds (the 비서 box; a goal card is
        // gone by then) sends the board right under it, and there it stays for the match, or until the user moves it.
        private float _webAside, _webFromX, _webFromY; private int _webAt, _webSeen; private string _webMatch; private bool _webOff;
        private float WebAside(Rect box, float screenHigh, string match)
        {
            if (_webMatch != match || _webFromX != _mvInfo.PosX || _webFromY != _mvInfo.PosY)
            { _webMatch = match; _webFromX = _mvInfo.PosX; _webFromY = _mvInfo.PosY; _webAside = 0f; _webSeen = 0; _webAt = Environment.TickCount; }
            if (_webOff || _deskBreak || unchecked(Environment.TickCount - _webAt) < 3000) return _webAside;
            _webAt = Environment.TickCount;
            try
            {
                if (!GameHasFocus()) return _webAside;
                var all = _infoCard.panel?.visualTree?.worldBound ?? default; if (all.width < 100f) return _webAside;
                float down = WebPieceOver(box.x / all.width, (_webFromY + _webAside) / all.height, box.width / all.width, box.height / all.height) * all.height;
                _webSeen = down > 0f ? _webSeen + 1 : 0;
                if (_webSeen < 4) return _webAside;
                _webSeen = 0;
                float to = _webAside + down + 6f * DeskUnit;
                if (_webFromY + to + box.height > screenHigh) return _webAside;
                _webAside = to;
                Plugin.L.LogInfo(FormattableString.Invariant($"[web-clear] info stands {to:0} lower, under a web piece"));
            }
            catch (Exception e) { _webOff = true; Plugin.L.LogInfo("[web-clear] skipped: " + e.GetType().Name); }
            return _webAside;
        }

        /// <summary>How far down (share of the screen's height) the box has to go until no piece of the app's windows lies on it. 0 = nothing there.</summary>
        private float WebPieceOver(float x, float y, float w, float h)
        {
            var fm = GetForegroundWindow();
            if (fm == IntPtr.Zero || !GetClientRect(fm, out var area)) return 0f;
            var zero = new TbPoint(); if (!ClientToScreen(fm, ref zero)) return 0f;
            int sw = area.Right - area.Left, sh = area.Bottom - area.Top; if (sw < 200 || sh < 200) return 0f;
            var region = CreateRectRgn(0, 0, 0, 0); if (region == IntPtr.Zero) return 0f;
            try
            {
                var window = fm; float most = 0f;
                for (int i = 0; i < 60 && (window = GetWindow(window, 3)) != IntPtr.Zero; i++)
                {
                    if (!IsWindowVisible(window) || !GetWindowRect(window, out var r) || GetWindowRgn(window, region) < 2) continue;   // 2, 3 = it has a shape that is not empty
                    if (GetLayeredWindowAttributes(window, out _, out byte alpha, out uint how) && (how & 2) != 0 && alpha < 40) continue;
                    GetWindowThreadProcessId(window, out var pid); if (!IsYagobi(pid)) continue;
                    int left = zero.X + (int)(x * sw) - r.Left, top = zero.Y + (int)(y * sh) - r.Top, wide = (int)(w * sw), high = (int)(h * sh), by = 0;
                    bool On(int d) { var at = new TbRect { Left = left, Top = top + d, Right = left + wide, Bottom = top + d + high }; return RectInRegion(region, ref at); }
                    if (!On(0)) continue;
                    while (by < sh && On(by)) by += 4;
                    most = Math.Max(most, by / (float)sh);
                }
                return most;
            }
            finally { DeleteObject(region); }
        }

        // goal-room-v1 (jacob 12-24 picked "옆 빈자리로 비키기", GOAL shrinks in the middle): on a small screen the fan chat window reaches the GOAL
        // scene. Between goals, every 3 s, the room from the middle to that window is measured and the next scene is drawn just small enough.
        // Only in its first place, never under the size its names can be read at, and not when the window stands in the very middle.
        private int _roomAt; private bool _roomOff;
        private void GoalRoom(GoalBandView v)
        {
            if (_roomOff || unchecked(Environment.TickCount - _roomAt) < 3000) return;
            _roomAt = Environment.TickCount;
            try
            {
                if (!GameHasFocus()) return;
                float k = 1f, wide = Screen.width / PpPanelScale(), half = wide > 100f ? v.Width * _mvGoal.R3Zoom / wide / 2f : 0f;
                if (_igPlace != "tr" && half is > 0f and < .5f)
                {
                    float room = SideRoom(.5f - .13f * _mvGoal.R3Zoom, .5f + .13f * _mvGoal.R3Zoom) - .006f;
                    if (room < half) k = Mathf.Min(1f, Mathf.Max(room / half, Mathf.Max(.6f, GoalLeastZoom / _mvGoal.R3Zoom)));
                }
                _mvGoal.Squeeze(k);
            }
            catch (Exception e) { _roomOff = true; Plugin.L.LogInfo("[goal-room] off: " + e.GetType().Name); }
        }

        /// <summary>From the middle of FM's picture to the nearest side of an app window that stands in the band y0..y1 (shares of the picture); 1 = nothing there.</summary>
        private float SideRoom(float y0, float y1)
        {
            var fm = GetForegroundWindow();
            if (fm == IntPtr.Zero || !GetClientRect(fm, out var area)) return 1f;
            var zero = new TbPoint(); if (!ClientToScreen(fm, ref zero)) return 1f;
            float sw = area.Right - area.Left, sh = area.Bottom - area.Top, room = 1f; if (sw < 200f || sh < 200f) return 1f;
            var window = fm;
            for (int i = 0; i < 60 && (window = GetWindow(window, 3)) != IntPtr.Zero; i++)
            {
                if (!IsWindowVisible(window) || !GetWindowRect(window, out var r)) continue;
                if ((float)(r.Right - r.Left) * (r.Bottom - r.Top) > sw * sh * .4f) continue;   // the app's own big window, or the see-through stage
                if (GetLayeredWindowAttributes(window, out _, out byte alpha, out uint how) && (how & 2) != 0 && alpha < 40) continue;
                float left = (r.Left - zero.X) / sw, right = (r.Right - zero.X) / sw, top = (r.Top - zero.Y) / sh, down = (r.Bottom - zero.Y) / sh;
                if (down <= y0 || top >= y1 || right <= 0f || left >= 1f || left <= .5f && right >= .5f) continue;
                GetWindowThreadProcessId(window, out var pid); if (!IsYagobi(pid)) continue;
                room = Mathf.Min(room, left > .5f ? left - .5f : .5f - right);
            }
            return room;
        }

        private bool IsYagobi(uint pid)
        {
            if (pid == 0 || pid == _otherPid) return false;
            if (pid == _yagobiPid) return true;
            bool ours = false;
            try { using var p = System.Diagnostics.Process.GetProcessById((int)pid); ours = p.ProcessName.StartsWith("Yagobi", StringComparison.OrdinalIgnoreCase); } catch (Exception) { }
            if (ours) _yagobiPid = pid; else _otherPid = pid;
            return ours;
        }

        [DllImport("user32.dll")] private static extern IntPtr GetWindow(IntPtr window, uint which);
        [DllImport("user32.dll")] private static extern int GetWindowRgn(IntPtr window, IntPtr region);
        [DllImport("gdi32.dll")] private static extern IntPtr CreateRectRgn(int left, int top, int right, int bottom);
        [DllImport("gdi32.dll")] private static extern bool RectInRegion(IntPtr region, ref TbRect rect);
        [DllImport("gdi32.dll")] private static extern bool DeleteObject(IntPtr handle);
        [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr window);
        [DllImport("user32.dll")] private static extern bool GetWindowRect(IntPtr window, out TbRect rect);
        [DllImport("user32.dll")] private static extern bool GetLayeredWindowAttributes(IntPtr window, out uint key, out byte alpha, out uint how);
    }
}
