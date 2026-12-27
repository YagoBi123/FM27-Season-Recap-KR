using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // moment-wall-v1 (jacob 12-25 "지금방식이나 b 좋아", "더 다듬어바"; 12-26 "바로전에 화면 전에 뜨는거없애자"): when FM's team talk opens, a win and our MOM hang
    // on the dressing-room wall as two posters, the win at the left, the MOM at the right, until he leaves. Only where the talk leaves the wall free: its panels are measured (skins differ), and without room for a poster
    // the thin band below the talk comes as before. The fan chat and the app's other small windows are never covered. Nothing moves once the
    // scene has come to rest, so the posters cost no work while they hang.
    internal sealed partial class ReportPanel
    {
        private const float PosterW = 352f, PosterH = 442f, PosterWide = 380f, PosterEdge = 6f, PosterTop = 136f, PosterScore = 140f, PosterDrop = .35f;
        private const double WallWait = 1.5, WallFor = 300;

        // True = this turn belongs to the wall (or to the wait for it).
        private bool TickWall(MomentView v, DateTime now)
        {
            if (!v.Hangs) return false;
            if (v.Form == MomentForm.Wall)
            {
                if (_open || !MomentTalk || (now - v.WallAt).TotalSeconds > WallFor) { Plugin.L.LogInfo("[moment] the posters are taken down"); EndMoment(now); return true; }
                // FM draws its talk anew now and then: out of sight at once when it goes, and back only if it is there again.
                bool there = PanelWatch.TalkShown || now >= v.LookAt && PanelWatch.TalkBox(out _);
                if (there != (v.AwayAt == DateTime.MinValue)) { v.AwayAt = there ? DateTime.MinValue : now; SetScorerDisplay(v.Root, there); }
                if (!there) { if (now >= v.LookAt) v.LookAt = now.AddMilliseconds(250); return true; }
                LookAtWall(v, now);
                PoseWall(v, (float)(now - v.WallAt).TotalSeconds);
                return true;
            }
            if (v.Talk) return false;   // the thin band, there was no room
            if (!MomentTalk)
            {
                v.Playing = false; v.HangAt = default;   // the talk closed before anything hung: back to waiting
                return true;
            }
            if (v.HangAt == default) v.HangAt = now;
            if (now < v.LookAt) return true;
            v.LookAt = now.AddMilliseconds(150);
            bool seen = PanelWatch.TalkBox(out _);
            if (!seen && (now - v.HangAt).TotalSeconds < WallWait) return true;   // FM is still building its screen
            v.Talk = true; v.AwayAt = DateTime.MinValue;
            PlaceMoment(v);
            if (v.Form != MomentForm.Wall)
            {
                if (v.Play.Hero) { Plugin.L.LogInfo("[moment] no free wall for the title's poster"); EndMoment(now); return true; }   // its scene has played
                Plugin.L.LogInfo("[moment] " + v.Kind + ": no free wall in the team talk" + (seen ? "" : " (its panels were not found)") + ", thin band");
                v.Began = now;
                SetScorerDisplay(v.Root, true);
                return false;
            }
            v.WallAt = now; v.LookAt = default;
            PoseWall(v, 0f);
            SetScorerDisplay(v.Root, true);
            Plugin.L.LogInfo("[moment] " + v.Play.Id + (v.HungMom ? " + " + v.Mate.Play.Id : "") + " on the dressing-room wall, talk " + v.Talked);
            return true;
        }

        // FM's panels slide in at first, and the chat may be moved onto a poster at any time.
        private void LookAtWall(MomentView v, DateTime now)
        {
            if (now < v.LookAt) return;
            bool young = (now - v.WallAt).TotalSeconds < 2;
            v.LookAt = now.AddMilliseconds(young ? 250 : 1000);
            bool again = v.PanelW != Screen.width || v.PanelH != Screen.height;
            if (young && PanelWatch.TalkBox(out var box)) again |= Mathf.Abs(box.x - v.Talked.x) + Mathf.Abs(box.xMax - v.Talked.xMax) > .006f;
            if (!again)
            {
                float k = PpPanelScale(), sw = Screen.width / k, sh = Screen.height / k;
                for (int i = 0; i < (v.HungMom ? 2 : 1); i++)
                {
                    var s = v.Posters[i].Box.style;
                    if (ChatOver(s.left.value.value / sw, s.top.value.value / sh, s.width.value.value / sw, s.height.value.value / sh)) { again = true; break; }
                }
            }
            if (!again) return;
            PlaceMoment(v);
            if (v.Form == MomentForm.Wall) return;
            Plugin.L.LogInfo("[moment] no free wall any more"); EndMoment(now);
        }

        private bool PlaceWall(MomentView v)
        {
            if (!v.Talk || !v.Hangs || v.Stage == null || !PanelWatch.TalkBox(out var talk)) { if (v.Form == MomentForm.Wall) v.Form = MomentForm.Thin; return false; }
            var room = new WallRoom(talk); float sw = room.W, sh = room.H, q = room.Q, gap = room.Gap, k = PpPanelScale();
            v.Half = true;
            float tall = PosterH / PosterW, first = v.Kind != "mom" && !v.Play.Hero && ShowsScore(v.Art.Nodes, v.Marks) ? WinTall : tall;
            bool Spot(bool atRight, float below, out Rect at, float high) => WallSpot(room, atRight, high, below, out at);
            float top = PosterTop * q;
            bool mom = v.Mate?.Ready == true;
            if (!Spot(false, top, out var one, first) && !Spot(true, top, out one, first)) { if (v.Form == MomentForm.Wall) v.Form = MomentForm.Thin; return false; }
            var two = default(Rect);
            bool atLeft = one.x < sw / 2f;
            if (mom) mom = atLeft ? Spot(true, top, out two, tall) || Spot(false, one.yMax + 2f * gap, out two, tall) : Spot(true, one.yMax + 2f * gap, out two, tall);

            v.Form = MomentForm.Wall; v.Talked = talk; v.HungMom = mom; v.Fit = default; v.Wide = v.Fills; v.Half = true;
            BandRect(v.Root, 0f, 0f, sw, sh); BandRect(v.Holder, 0f, 0f, sw, sh);
            OpenGate(v, sw, sh, 1f);
            v.Card.Box.style.backgroundColor = new StyleColor(Color.clear);
            v.Card.Pose(0f, 0f, 1f);
            foreach (var other in new[] { v.Row, v.Figure, v.Crest, v.Seam, v.Bar.Box }) if (other != null) SetScorerDisplay(other, false);
            if (v.Posters == null) BuildPosters(v);
            SetScorerDisplay(v.Posters[1].Box, mom);
            Arrange(v);
            Hang(v, v, 0, one, q);
            if (mom) Hang(v, v.Mate, 1, two, q);

            HangPhoto(v, room, atLeft, one, mom ? two : default);

            // One × for both, on the last poster; "장면 끄기" beside it only under the mouse.
            var last = v.Posters[mom ? 1 : 0].Box; var on = mom ? two : one;
            if (v.CloseOn != (mom ? 2 : 1)) { v.CloseOn = mom ? 2 : 1; last.Add(v.Off); last.Add(v.Close); }
            float side = Mathf.Max(30f * q, 22f / k), font = Mathf.Max(17f * q, 12f / k), edge = (PosterEdge + 8f) * q, offW = Mathf.Min(Mathf.Max(96f * q, font * (MomentArt.Em(v.Off.text) + 1.6f)), on.width - side - 3f * edge);
            BandRect(v.Close, on.width - edge - side, edge, side, side);
            BandRect(v.Off, on.width - edge - side - 8f * q - offW, edge, offW, side);
            v.Close.style.fontSize = new StyleLength(side * .72f); v.Off.style.fontSize = new StyleLength(font);
            if (v.Hover != null) v.Hover.Box = last;
            v.PanelW = Screen.width; v.PanelH = Screen.height;
            return true;
        }

        // goal-photo-v1: FM's own picture of the goal, on paper like the posters, under one of them where the wall is still free.
        private void HangPhoto(MomentView v, WallRoom room, bool atLeft, Rect win, Rect mom)
        {
            if (!v.Pictures.TryGetValue("@photo", out var picture) || !v.Sizes.TryGetValue("@photo", out var px)) return;
            float inner = PosterW - 2f * PosterEdge, high = (inner * px.H / px.W + 2f * PosterEdge) / PosterW, gap = 2f * room.Gap;
            bool free = WallSpot(room, !atLeft, high, (mom.height > 0f && mom.x > room.W / 2f != atLeft ? mom.yMax : win.yMax) + gap, out var at)
                || WallSpot(room, atLeft, high, (mom.height > 0f && mom.x > room.W / 2f == atLeft ? mom.yMax + gap : PosterTop * room.Q), out at);
            if (v.Photo == null)
            {
                if (!free) return;
                v.Photo = BandBox(v.Card.Box); v.Photo.style.backgroundColor = new StyleColor(Pc(203, 198, 186));
                v.PhotoArt = BandBox(v.Photo); SetPicture(v.PhotoArt, picture);
            }
            SetScorerDisplay(v.Photo, free);
            if (!free) return;
            float edge = PosterEdge * at.width / PosterW;
            BandRect(v.Photo, at.x, at.y, at.width, at.height);
            BandRect(v.PhotoArt, edge, edge, at.width - 2f * edge, at.height - 2f * edge);
        }

        // The bare wall left and right of the talk, in panel units; Q = one unit of the mockup (2405 × 1392).
        private readonly struct WallRoom
        {
            internal readonly float W, H, Q, Gap, Px; internal readonly Rect Talk;
            internal WallRoom(Rect talk)
            {
                Px = PpPanelScale(); W = Screen.width / Px; H = Screen.height / Px; Q = Mathf.Max(.64f, Mathf.Min(Screen.width / 2405f, Screen.height / 1392f)) / Px; Gap = 12f * Q; Talk = talk;
            }
            internal float Wide(bool atRight) => Mathf.Min(PosterWide * Q, (atRight ? 1f - Talk.xMax : Talk.x) * W - 2f * Gap);
        }

        // A place on one side for something `tall` times as high as it is wide: down the wall in small steps until the chat is not in the way.
        private bool WallSpot(WallRoom room, bool atRight, float tall, float below, out Rect at)
        {
            float w = room.Wide(atRight), h = w * tall, free = (atRight ? 1f - room.Talk.xMax : room.Talk.x) * room.W;
            at = default;
            if (w * room.Px < 180f) return false;
            float x = (atRight ? room.Talk.xMax * room.W : 0f) + (free - w) / 2f;
            for (float y = below; y + h <= room.H - room.Gap; y += 30f * room.Q)
                if (!ChatOver(x / room.W, y / room.H, w / room.W, h / room.H)) { at = new Rect(x, y, w, h); return true; }
            return false;
        }

        // one-win-v1 (jacob 12-26 "왼쪽 위 승리는 왜 두개야"): a scene that says the score itself gets no second one under it, and its poster ends with the art.
        private const float WinTall = (MomentArt.HalfHigh / MomentArt.Width * (PosterW - 2f * PosterEdge) + 2f * PosterEdge) / PosterW;
        private static bool ShowsScore(MomentArt.Node[] nodes, HashSet<string> marks)
        {
            if (nodes == null) return false;
            foreach (var n in nodes)
            {
                if (n.When is "!half" or "!wide" || n.When is not ("half" or "wide") && !MomentArt.Wanted(n.When, marks)) continue;
                if (n.Kind == 'n' && n.Value is "h" or "u" || ShowsScore(n.Children, marks)) return true;
            }
            return false;
        }

        private void BuildPosters(MomentView v)
        {
            v.Posters = new LabPart[2];
            for (int i = 0; i < 2; i++)
            {
                var poster = v.Posters[i] = LabBox(v.Card.Box);
                poster.Box.style.backgroundColor = new StyleColor(Pc(203, 198, 186));   // paper
                for (int peg = 0; peg < 2; peg++) { v.Pegs[i * 2 + peg] = BandBox(poster.Box); v.Pegs[i * 2 + peg].style.backgroundColor = new StyleColor(Pc(43, 45, 51)); }
            }
            v.Posters[0].Box.Add(v.Clip);
            if (v.Mate != null) v.Posters[1].Box.Add(v.Mate.Clip);
            if (v.Kind == "mom" || !v.Play.Hero && ShowsScore(v.Art.Nodes, v.Marks)) return;
            // The score under a win that has none of its own: our club's colour, both crests, who won.
            v.Plate = BandBox(v.Posters[0].Box);
            v.Plate.style.backgroundColor = new StyleColor(v.Play.Hero ? Set51.Panel : Pc((byte)(v.Ink >> 16), (byte)(v.Ink >> 8), (byte)v.Ink));
            var n = v.Play.Numbers; var t = v.Play.Text;
            bool home = n.ContainsKey("h") && n.ContainsKey("a");
            string a = home ? "h" : "u", b = home ? "a" : "o";
            var score = v.Score = BandLabel(v.Plate, Color.white); score.text = n.TryGetValue(a, out var us) && n.TryGetValue(b, out var them) ? us + " : " + them : "";
            string Of(string key) => t.TryGetValue(key, out var text) ? text : "";
            string who = Of("tag") is { Length: > 0 } tag ? SceneWords.Say(tag) : Of("win"), comp = Of("comp");
            var line = v.Line = BandLabel(v.Plate, Color.white); line.text = v.Play.Hero ? Of("year") : who.Length == 0 ? comp : comp.Length == 0 ? who : who + " · " + comp;
            for (int c = 0; c < 2; c++)
            {
                var crest = v.Crests[c] = BandBox(v.Plate);
                if (v.Pictures.TryGetValue("@" + (c == 0 ? a : b), out var picture)) SetPicture(crest, picture);
            }
        }

        // One scene on its poster: paper edge, pegs, the half arrangement of the scene, and the score under a win.
        private void Hang(MomentView v, MomentView scene, int i, Rect at, float q)
        {
            var poster = v.Posters[i].Box; float s = at.width / PosterW, edge = PosterEdge * s, w = at.width - 2f * edge, h = at.height - 2f * edge;
            BandRect(poster, at.x, at.y, at.width, at.height);
            for (int peg = 0; peg < 2; peg++) { var one = v.Pegs[i * 2 + peg]; BandRect(one, peg == 0 ? 22f * s : at.width - 37f * s, -11f * s, 15f * s, 22f * s); Round(one, 3f * s); }
            bool win = i == 0 && v.Kind != "mom", plate = win && v.Plate != null;
            float art = plate ? h - PosterScore * s : h;
            Round(scene.Clip, 0f);
            BandRect(scene.Clip, edge, edge, w, art);
            if (win && v.Play.Hero) HeroPoster(v, s, w, art);
            else PlaceMomentArt(scene, win ? Mathf.Min(w / MomentArt.Width, art / MomentArt.HalfHigh) : Mathf.Min(w / MomentArt.MateWidth, art / MomentArt.MateHigh), w, art, false);
            if (!plate) return;
            float ph = PosterScore * s, size = 50f * s, small = 21f * s, half = MomentArt.Em(v.Score.text) * size / 2f + 44f * s, mid = 50f * s;
            BandRect(v.Plate, edge, edge + art, w, ph);
            var score = v.Score; var line = v.Line;
            BandRect(score, 0f, mid - size, w, size * 2f); score.style.fontSize = new StyleLength(size);
            BandRect(line, 0f, 106f * s - small, w, small * 2f); line.style.fontSize = new StyleLength(Mathf.Min(small, w * .94f / Mathf.Max(1f, BoardWide(line.text))));
            for (int c = 0; c < 2; c++)
            {
                string key = "@" + (c == 0 ? v.Play.Numbers.ContainsKey("h") ? "h" : "u" : v.Play.Numbers.ContainsKey("h") ? "a" : "o");
                var crest = v.Crests[c];
                bool on = v.Sizes.TryGetValue(key, out var px);
                SetScorerDisplay(crest, on);
                if (!on) continue;
                float fit = 52f * s / Mathf.Max(px.W, px.H), cw = px.W * fit, ch = px.H * fit;
                BandRect(crest, w / 2f + (c == 0 ? -half : half) - cw / 2f, mid - ch / 2f, cw, ch);
            }
        }

        // wall-title-v1 (jacob 12-26, the wall on the day the league was won): the trophy, what was won and by whom, on our colour. Lengths as in Hang.
        private void HeroPoster(MomentView v, float s, float w, float h)
        {
            if (v.Sheet == null) v.Sheet = BandBox(v.Clip);
            var on = v.Sheet; on.Clear(); BandRect(on, 0f, 0f, w, h);
            on.style.backgroundColor = new StyleColor(Pc((byte)(v.Ink >> 16), (byte)(v.Ink >> 8), (byte)v.Ink));
            float wide = w / s, high = h / s; bool trophy = v.Pictures.ContainsKey("@t"); string top = trophy ? "@t" : "@u";
            void Show(string key, float x, float y, float box, float tall)
            {
                if (!v.Pictures.TryGetValue(key, out var picture) || !v.Sizes.TryGetValue(key, out var px)) return;
                float fit = Mathf.Min(box / px.W, tall / px.H); var one = BandBox(on);
                BandRect(one, (x - px.W * fit / 2f) * s, (y - px.H * fit / 2f) * s, px.W * fit * s, px.H * fit * s); SetPicture(one, picture);
            }
            Show(top, wide / 2f, 14f + (high - 134f) / 2f, wide * .62f, high - 134f);
            string Of(string key) => v.Play.Text.TryGetValue(key, out var text) ? text : "";
            Say(on, SceneWords.Say(Of("tag")), 14f, high - 78f, wide - 28f, 62f, Color.white, s, TextAnchor.MiddleCenter);
            Say(on, Of("comp"), 14f, high - 26f, wide - 28f, 25f, Color.white, s, TextAnchor.MiddleCenter);
        }

        private static void PoseWall(MomentView v, float age)
        {
            for (int i = 0; i < 2; i++)
            {
                if (i == 1 && !v.HungMom) continue;
                float on = Mathf.Clamp01((age - .15f * i) / PosterDrop), eased = 1f - (1f - on) * (1f - on) * (1f - on);
                v.Posters[i].Pose(0f, (1f - eased) * -26f * v.Posters[i].Box.style.width.value.value / PosterW, on);
                var scene = i == 0 ? v : v.Mate;
                float at = Mathf.Min(age, scene.Art.Length - 1f);   // it plays once, then hangs there finished
                if (scene.Rested == at) continue;
                scene.Rested = at;
                PoseMomentArt(scene, at);
            }
        }

        // The arrangement of the scene for the shape it stands in now.
        private static void Arrange(MomentView v)
        {
            v.Rested = -1f;
            if (v.Mate != null) v.Mate.Rested = -1f;
            if (!v.Turns) return;
            if (v.Wide) v.Marks.Add("wide"); else v.Marks.Remove("wide");
            if (v.Half) v.Marks.Add("half"); else v.Marks.Remove("half");
            foreach (var box in v.Boxes) if (box.When != null) { box.Off = !MomentArt.Wanted(box.When, v.Marks); SetScorerDisplay(box.Outer.Box, !box.Off); }
        }

        // The frame opens from the middle to both sides; share 1 = open, and nothing is cut off then.
        private void OpenGate(MomentView v, float w, float h, float share)
        {
            if (v.Open == share && v.CardW == w && v.CardH == h) return;
            bool cut = share < 1f;
            if (_clip && cut != v.Cut) { v.Cut = cut; v.Gate.style.overflow = cut ? _hidden : new StyleEnum<Overflow>(Overflow.Visible); }
            v.Open = share; v.CardW = w; v.CardH = h;
            float side = (1f - share) * w / 2f;
            BandRect(v.Gate, side, 0f, w - 2f * side, h);
            BandRect(v.Card.Box, -side, 0f, w, h);
        }

        private sealed partial class MomentView { internal bool Cut; internal float Rested = -1f; internal int CloseOn; internal readonly VisualElement[] Pegs = new VisualElement[4], Crests = new VisualElement[2]; internal Label Score, Line; internal VisualElement Photo, PhotoArt; internal VisualElement Sheet; }
    }
}
