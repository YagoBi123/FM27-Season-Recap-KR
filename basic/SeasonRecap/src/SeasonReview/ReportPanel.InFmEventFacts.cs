using System;
using Bounds = SeasonReview.SubCardPlacement.Box;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private ReportArtwork EventGraphics => LiveHub.LastSeasonData?.Artwork ?? _model?.Artwork ?? _lastShown?.Artwork;

        // UI thread: take a snapshot of this incident. A cancellation may still carry
        // the pre-correction score. A new goal must never inherit the last scorer.
        private Action<GoalBar> EventFacts(GoalFxArt.Call call, string comp)
        {
            Plugin.LoadArtworkDecoder();
            GoalCrests(out var h, out var a);
            bool home = h != null, away = a != null;
            var graphics = EventGraphics;
            var verdict = _goalVerdict;
            string name = "", season = "";
            string club = NoEmoji((call.Side == 0 ? call.HomeName : call.AwayName)?.Trim() ?? "");
            if (club == "?") club = "";
            if (!_gtUp && verdict != null && verdict.Serial == GoalEffectSerial && verdict.Home == _igHomeScored &&
                verdict.Against == _igTheirs && (verdict.Hs == call.Home && verdict.As == call.Away ||
                call.Plate == "cancel" && verdict.Hs == call.OldHome && verdict.As == call.OldAway))
            {
                var record = verdict.Name;
                bool own = record.OwnGoal;
                if (record.Official || record.Source != null)
                {
                    name = NoEmoji((own && !_igTheirs ? record.OwnBy : record.Who)?.Trim() ?? "");
                    if (name == "?") name = "";
                    if (own && name.Length != 0) name += BarSay(" (자책)", " (OG)");
                }
                if (call.Plate == "stands" && !own && !_igTheirs && name.Length > 0 && !InFmStatsHeld &&
                    verdict.Feed?.Card?.Wm is > 0 && SameScorer(verdict.Feed.Who, record.Who) && ShowScorerSeason())
                {
                    var n = verdict.Feed.Card.Wm;
                    season = BarSay("시즌 " + n + "골", n + " this season");
                }
            }
            var words = new[] { name, season.Length != 0 ? "" : club, season };   // a season figure is only told of our own man, so the club would only make his line small
            string minute = call.Minute?.Trim() ?? "";
            if (minute.Length != 0 && !char.IsDigit(minute[0])) minute = "";
            return bar =>
            {
                bar.Minute = minute;
                PrepareEvent(bar, comp, graphics, call.English, words, home, away);
            };
        }

        // Worker only. Use complete user graphics, never the dissected parts of our GOAL scene.
        private static void PrepareEvent(GoalBar bar, string comp, ReportArtwork graphics, bool english, string[] words, bool home, bool away)
        {
            bar.EventEnabled = true;
            bar.EventEnglish = english; bar.EventWords = words;
            bar.EventBadges[0] = home; bar.EventBadges[1] = away;
            if (!string.IsNullOrEmpty(comp) && CompMark.Fits(bar.Id, comp))
            {
                var picture = CompMark.Of(comp);
                if (picture.Rgba != null) bar.EventLogo = GoalFxArt.ShapeOf(picture);
                if (graphics != null && bar.Id is "nova" or "bund")
                {
                    try
                    {
                        if (BarPixels(graphics.CompBall(comp), 240) is { } p)
                        {
                            var ball = new BoardArt.Picture { W = p.Width, H = p.Height, Rgba = (byte[])p.Rgba.Clone() };
                            BoardArt.Turn(ball); bar.EventBall = GoalFxArt.ShapeOf(ball);
                        }
                    }
                    catch (Exception) { } // An optional, missing or broken image must not lose the event.
                }
            }
            bar.EventSprite = bar.EventMark(true);
        }

        // Same visible, small app windows as AppWindowOver. Sample the geometry once,
        // not once per candidate and never from an animation tick.
        private void EventWindows(Span<Bounds> walls, ref int n, float sw, float sh)
        {
            try
            {
                if (!GameHasFocus()) return;
                var fm = GetForegroundWindow();
                if (fm == IntPtr.Zero || !GetClientRect(fm, out var area)) return;
                var zero = new TbPoint(); if (!ClientToScreen(fm, ref zero)) return;
                float w = area.Right - area.Left, h = area.Bottom - area.Top;
                if (w < 200 || h < 200) return;
                var window = fm;
                for (int i = 0; i < 60 && n < walls.Length && (window = GetWindow(window, 3)) != IntPtr.Zero; ++i)
                {
                    if (!IsWindowVisible(window) || !GetWindowRect(window, out var r)) continue;
                    float width = r.Right - r.Left, height = r.Bottom - r.Top;
                    if (width * height > w * h * .4f || r.Right <= zero.X || r.Left >= zero.X + w ||
                        r.Bottom <= zero.Y || r.Top >= zero.Y + h) continue;
                    if (GetLayeredWindowAttributes(window, out _, out byte alpha, out uint how) && (how & 2) != 0 && alpha < 40) continue;
                    GetWindowThreadProcessId(window, out var pid);
                    if (IsYagobi(pid)) walls[n++] = new Bounds((r.Left - zero.X) * sw / w, (r.Top - zero.Y) * sh / h, width * sw / w, height * sh / h);
                }
            }
            catch (Exception) { } // The in-panel obstacles are usable without native windows.
        }

        // Automatic seat only. Keep the requested size whenever it fits, even if the
        // free rectangle is between two windows. No saved zoom or position is changed.
        private float ClearSubSeat(ref float x, ref float y, float width, float height, float sw, float sh, float u)
        {
            var root = new Bounds(0, 0, sw, sh);
            Span<Bounds> walls = stackalloc Bounds[16];
            int n = 0;
            if (_boardVisible) walls[n++] = SubObstacle(_infoObject, _boardCard, root);
            if (IsInFmScorerShowing) walls[n++] = SubObstacle(_scorerObject, _scorerCard, root);
            if (_ppVisible) walls[n++] = SubObstacle(_ppObject, _ppBoard, root);
            if (_capVisible) walls[n++] = SubObstacle(_infoObject, _capCard, root);
            if (_infoVisible) walls[n++] = SubObstacle(_infoObject, _infoCard, root);
            EventWindows(walls, ref n, sw, sh);
            float gap = 6f * u, edge = gap + .05f, top = 106f * u, bottom = LineTop(sh) - 14f * u;
            var obstacles = walls.Slice(0, n);
            Span<float> xs = stackalloc float[36], ys = stackalloc float[34];
            for (int step = 0; step <= 16; ++step)
            {
                float fit = 1f - step / 20f, w = width * fit, h = height * fit;
                if (w + 2 * edge > sw || h > bottom - top) continue;
                float start = Math.Min(y, bottom - h);
                xs[0] = x; xs[1] = edge; xs[2] = (sw - w) / 2; xs[3] = sw - edge - w;
                ys[0] = start; ys[1] = top;
                int nx = 4, ny = 2;
                foreach (var wall in obstacles)
                {
                    if (!wall.Valid) continue;
                    xs[nx++] = wall.X - edge - w; xs[nx++] = wall.Right + edge;
                    ys[ny++] = wall.Y - edge - h; ys[ny++] = wall.Bottom + edge;
                }
                float best = float.MaxValue, ax = x, ay = y;
                for (int j = 0; j < ny; j++)
                {
                    float by = ys[j]; if (by < top || by > bottom - h) continue;
                    for (int i = 0; i < nx; i++)
                    {
                        float bx = xs[i], cost = Math.Abs(bx - x) + Math.Abs(by - y);
                        if (cost >= best || !new Bounds(bx - gap, by - gap, w + 2 * gap, h + 2 * gap).Fits(root, obstacles)) continue;
                        if (cost == 0) return fit;
                        best = cost; ax = bx; ay = by;
                    }
                }
                if (best < float.MaxValue) { x = ax; y = ay; return fit; }
            }
            return 1f;
        }
    }
}