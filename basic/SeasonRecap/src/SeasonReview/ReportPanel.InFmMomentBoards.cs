using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // moment-boards-v1 (jacob 12-26 "라커룸 양옆에 저렇게나오면 … 빈자리들에 들어갈거 더 있을거같은데"; picked 말 걸어 볼 선수, 다음 경기 한 줄, 신문 1면 when the
    // chat leaves room, 순위 + 오늘 나온 기록): what else hangs in the dressing room during FM's team talk. The page writes the words once
    // (live/mod-moment.js boards()); here they only get a place: under the posters at the left, the front page at the right, one line under
    // the talk. A board without room stays away, none ever lies over FM's panels, its buttons or the chat. Drawn once, then still.
    internal sealed partial class ReportPanel
    {
        private sealed class BoardView
        {
            internal InFmMomentStore.Boards Words; internal GameObject Host; internal PanelSettings Own; internal VisualElement Root;
            internal readonly List<LabPart> Parts = new(); internal readonly List<Rect> Rects = new(); internal readonly List<object> Kept = new();
            internal HoverSet Hover; internal Rect Talked; internal string Plan; internal DateTime LookAt, UpAt, AwayAt = DateTime.MinValue; internal float Q; internal bool Still;
        }

        // comp-lux-v1: the boards wear the overlay set of the match, a paper or cloth of one colour with fine lines and one accent; without a set the stock purple.
        private sealed class WallWear { internal string Id = ""; internal bool Plain; internal Color Panel, Line, Text, Muted, Accent, Chip, ChipInk, Good, Bad; }
        private WallWear _wall = new();

        private WallWear WallLook()
        {
            string id = PieceStock("goal") ? "" : PieceId("goal") ?? "";
            if (CompArt.Of(id) is { } k) return new() { Id = id, Plain = true, Panel = LabInk(k.Bg), Line = LabInk(k.Line), Text = LabInk(k.Ink), Muted = LabInk(k.Soft), Accent = LabInk(k.Hot), Chip = LabInk(k.Fill), ChipInk = LabInk(k.FillInk), Good = LabInk(k.Mark), Bad = LabInk(k.Bad) };
            if (id == "isle") return new() { Id = id, Plain = true, Panel = LabInk(0x37003c), Line = LabInk(0x7d5183), Text = Color.white, Muted = LabInk(0xdcc8df), Accent = LabInk(0x00ff85), Chip = LabInk(0x00ff85), ChipInk = LabInk(0x37003c), Good = LabInk(0x00ff85), Bad = LabInk(0xff7aa8) };
            if (id == "nova") return new() { Id = id, Plain = true, Panel = LabInk(0x0b1354), Line = LabInk(0x4f5aa0), Text = Color.white, Muted = LabInk(0xc3ccf5), Accent = LabInk(0x9fd8ff), Chip = Color.white, ChipInk = LabInk(0x070c33), Good = LabInk(0x9fd8ff), Bad = LabInk(0xff9ac4) };
            return new() { Panel = Set51.Panel, Line = new Color(1f, 1f, 1f, .11f), Text = Set51.Text, Muted = Set51.Muted, Accent = Set51.Gold, Chip = Pc(243, 198, 74), ChipInk = Pc(26, 10, 42), Good = Pc(36, 128, 76), Bad = Pc(196, 54, 68) };
        }

        private BoardView _boards; private bool _boardCloseAsk, _boardOffAsk;

        private void TickBoards(DateTime now)
        {
            var words = InFmMomentStore.Wall; var v = _boards;
            if (v == null)
            {
                if (words == null || !MomentTalk || _open || now < _momentShutUntil || InFmMomentStore.Count > 0 || BoardsWait()) return;
                if (InFmCfg.MomentIsOff("wall")) { InFmMomentStore.TakeDown(); return; }
                _boards = v = new BoardView { Words = words };
            }
            if (_boardCloseAsk || _boardOffAsk)
            {
                bool off = _boardOffAsk; _boardCloseAsk = _boardOffAsk = false;
                if (off) InFmCfg.QueueMomentOff("wall");
                Plugin.L.LogInfo("[moment] the boards " + (off ? "switched off by the user" : "closed (×)"));
                DropBoards(true); return;
            }
            // Left the talk: gone at once, and for good, unless it was only a blink.
            bool there = MomentTalk && !_open && (PanelWatch.TalkShown || v.Host == null || now >= v.LookAt && PanelWatch.TalkBox(out _));
            if (!there)
            {
                if (v.AwayAt == DateTime.MinValue) { v.AwayAt = now; if (v.Root != null) SetScorerDisplay(v.Root, false); }
                if (now >= v.LookAt) v.LookAt = now.AddMilliseconds(250);
                if ((now - v.AwayAt).TotalSeconds > 2) DropBoards(true);
                return;
            }
            if (v.AwayAt != DateTime.MinValue) { v.AwayAt = DateTime.MinValue; if (v.Root != null) SetScorerDisplay(v.Root, true); }
            if (now >= v.LookAt)
            {
                bool young = v.UpAt == default || (now - v.UpAt).TotalSeconds < 2;
                v.LookAt = now.AddMilliseconds(young ? 250 : 1000);
                if (!BoardsWait()) PlanBoards(v, now, young);
            }
            if (v.Parts.Count > 0 && !v.Still)
            {
                float age = (float)(now - v.UpAt).TotalSeconds;
                for (int i = 0; i < v.Parts.Count; i++)
                {
                    float on = Mathf.Clamp01((age - .3f - .1f * i) / PosterDrop), eased = 1f - (1f - on) * (1f - on) * (1f - on);
                    v.Parts[i].Pose(0f, (1f - eased) * -26f * v.Q, on);
                    if (i == v.Parts.Count - 1 && on >= 1f) v.Still = true;
                }
            }
        }

        // The posters choose their places first.
        private bool BoardsWait() => _moment is { Hangs: true } m && m.Form != MomentForm.Wall && !m.Talk;

        private void DropBoards(bool forGood = false)
        {
            var v = _boards; _boards = null;
            if (forGood) InFmMomentStore.TakeDown();
            if (v == null) return;
            try { if (v.Hover != null) _hovSets.Remove(v.Hover); } catch (Exception) { }
            try { if (v.Host != null) UnityEngine.Object.Destroy(v.Host); } catch (Exception) { }
            try { if (v.Own != null) UnityEngine.Object.Destroy(v.Own); } catch (Exception) { }
        }

        // Where each board goes now. Only when that differs from what hangs there is anything drawn again.
        private void PlanBoards(BoardView v, DateTime now, bool young)
        {
            var talk = v.Talked;
            if ((young || talk.width <= 0f) && !PanelWatch.TalkBox(out talk)) return;
            if (Mathf.Abs(talk.x - v.Talked.x) + Mathf.Abs(talk.xMax - v.Talked.xMax) + Mathf.Abs(talk.yMax - v.Talked.yMax) > .006f) v.Talked = talk; else talk = v.Talked;
            var room = new WallRoom(talk); float q = room.Q, k = room.Px;
            float[] free = { PosterTop * q, PosterTop * q };   // left, right
            var m = _moment is { Form: MomentForm.Wall } hung ? hung : null;
            if (m != null) for (int i = 0; i < (m.HungMom ? 2 : 1); i++)
            {
                var s = m.Posters[i].Box.style; int side = s.left.value.value < room.W / 2f ? 0 : 1;
                free[side] = Mathf.Max(free[side], s.top.value.value + s.height.value.value + 30f * q);
            }
            var w = v.Words; var plan = new List<(char Kind, Rect At)>();
            void Try(char kind, float high, bool rightFirst)
            {
                for (int turn = 0; turn < 2; turn++)
                {
                    int side = rightFirst ? 1 - turn : turn;
                    if (!WallSpot(room, side == 1, high / PosterW, free[side], out var at)) continue;
                    free[side] = at.yMax + 30f * q; plan.Add((kind, at)); return;
                }
            }
            if (w.Talk != null) Try('t', 76f + 80f * w.Talk.Count, false);
            if (w.Rows != null || w.Records != null) Try('r', 24f + (w.Rows != null ? 52f + 53f * w.Rows.Count : 0f) + (w.Records != null ? 52f + 53f * w.Records.Count : 0f), false);
            if (w.Paper != null) Try('p', 280f, true);
            bool foot = _moment is { Playing: true } line && line.Form != MomentForm.Wall;   // a title's band has that place
            if (w.Next != null && !foot)
            {
                var at = new Rect(talk.x * room.W, talk.yMax * room.H + 18f * q, talk.width * room.W, 82f * q);
                if (at.yMax <= room.H - 6f * q && !ChatOver(at.x / room.W, at.y / room.H, at.width / room.W, at.height / room.H)) plan.Add(('n', at));
            }
            _wall = WallLook();
            string sign = _wall.Id + Screen.width + "x" + Screen.height + (m != null ? "m" : "");
            foreach (var (kind, at) in plan) sign += "|" + kind + Mathf.RoundToInt(at.x * k / 4f) + "," + Mathf.RoundToInt(at.y * k / 4f) + "," + Mathf.RoundToInt(at.width * k / 4f);
            if (sign == v.Plan) return;
            v.Plan = sign; v.Q = q;
            if (v.Host == null)
            {
                var (host, root, _) = CreateDocument(OwnName + "InFmMomentBoards", 2.78f, out var own);
                v.Host = host; v.Own = own; root.pickingMode = PickingMode.Ignore; v.Root = BandBox(root); v.UpAt = now;
            }
            if (v.Hover != null) { _hovSets.Remove(v.Hover); v.Hover = null; }
            v.Root.Clear(); v.Parts.Clear(); v.Kept.Clear(); v.Still = false;
            BandRect(v.Root, 0f, 0f, room.W, room.H);
            foreach (var (kind, at) in plan)
            {
                var part = LabBox(v.Root); v.Parts.Add(part);
                float edge = (kind == 'n' ? 5f : PosterEdge) * q;
                BandRect(part.Box, at.x, at.y, at.width, at.height);
                Fill(part.Box, 0f, 0f, at.width, at.height, _wall.Plain ? _wall.Line : Pc(203, 198, 186));
                if (kind != 'n') for (int peg = 0; peg < 2; peg++) Round(Fill(part.Box, peg == 0 ? 22f * q : at.width - 37f * q, -11f * q, 15f * q, 22f * q, Pc(43, 45, 51)), 3f * q);
                var sheet = Fill(part.Box, edge, edge, at.width - 2f * edge, at.height - 2f * edge, kind == 'p' ? Pc(241, 237, 226) : _wall.Panel);
                float u = kind == 'n' ? q : at.width / PosterW, wide = (at.width - 2f * edge) / u;
                if (kind == 't') TalkBoard(sheet, w, u, wide); else if (kind == 'r') TableBoard(sheet, w, u, wide); else if (kind == 'p') PaperBoard(sheet, w, u, wide); else NextLine(sheet, w, u, wide);
            }
            if (m == null && v.Parts.Count > 0) BoardButtons(v, plan[0].At, q, k);
            Plugin.L.LogInfo("[moment] boards in the team talk: " + (sign.IndexOf('|') < 0 ? "no room" : sign) + ", talk " + talk);
        }

        // Without a poster to carry it, the × sits on the first board.
        private void BoardButtons(BoardView v, Rect at, float q, float k)
        {
            var on = v.Parts[0].Box;
            var off = MomentButton(on, v.Kept, SceneWords.Say("장면 끄기"), () => _boardOffAsk = true); var close = MomentButton(on, v.Kept, "×", () => _boardCloseAsk = true);
            float side = Mathf.Max(30f * q, 22f / k), font = Mathf.Max(17f * q, 12f / k), offW = Mathf.Max(96f * q, font * (MomentArt.Em(off.text) + 1.6f)), edge = 12f * q;
            BandRect(close, at.width - edge - side, edge, side, side); BandRect(off, at.width - edge - side - 8f * q - offW, edge, offW, side);
            close.style.fontSize = new StyleLength(side * .72f); off.style.fontSize = new StyleLength(font);
            Round(close, 7f * q); Round(off, 7f * q);
            v.Hover = HoverReveal(on, off);
        }

        // ---- the boards; lengths in units of the mockup, u = one of them ----

        private static VisualElement Fill(VisualElement on, float x, float y, float w, float h, Color color)
        {
            var box = BandBox(on); BandRect(box, x, y, w, h); box.style.backgroundColor = new StyleColor(color); return box;
        }

        // board-fit-v1 (jacob 12-26 "...도 고치고"): how wide FM's own bold letters really are, measured on his screen. MomentArt.Em is the shop's
        // font: Korean came out a sixth wider than that, and the ends became dots.
        private static float BoardWide(string line)
        {
            float w = 0f;
            foreach (char c in line)
                w += c >= 0x1100 ? 1.08f : c is ' ' or '\u00b7' ? .52f : c is '.' or ',' or '\'' or ':' ? .36f : c is '%' or 'M' or 'W' or 'm' or 'w' ? .96f : c is >= 'A' and <= 'Z' ? .74f : .62f;
            return w;
        }

        // The words on two lines, as even as they go; null = one word only.
        private static (string, string)? Halves(string text)
        {
            int best = -1; float least = float.MaxValue;
            for (int i = text.IndexOf(' '); i > 0; i = text.IndexOf(' ', i + 1))
            {
                float wide = Mathf.Max(BoardWide(text[..i]), BoardWide(text[(i + 1)..]));
                if (wide < least) { least = wide; best = i; }
            }
            return best < 0 ? null : (text[..best], text[(best + 1)..]);
        }

        // Middle at y. Too long: smaller letters down to two thirds, then two lines; nothing is cut.
        private Label Say(VisualElement on, string text, float x, float y, float w, float size, Color ink, float u, TextAnchor align = TextAnchor.MiddleLeft)
        {
            float fit = w / Mathf.Max(1f, BoardWide(text));
            if (fit < size * .68f && Halves(text) is var (one, two))
            {
                float half = Mathf.Min(size * .74f, w / Mathf.Max(1f, Mathf.Max(BoardWide(one), BoardWide(two))));
                Say(on, one, x, y - half * .6f, w, half, ink, u, align);
                return Say(on, two, x, y + half * .6f, w, half, ink, u, align);
            }
            var label = BandLabel(on, ink, align); label.text = text;
            size = Mathf.Min(size, fit);
            label.style.fontSize = new StyleLength(size * u);
            BandRect(label, x * u, (y - size) * u, w * u, size * 2f * u);
            return label;
        }

        private void Heading(VisualElement on, string text, float y, float u, float wide) => Say(on, text, 18f, y + 27f, wide - 90f, 23f, _wall.Accent, u);
        private void Rule(VisualElement on, float y, float u, float wide) => Fill(on, 0f, y * u, wide * u, Mathf.Max(1f, u), _wall.Line);

        private void TalkBoard(VisualElement on, InFmMomentStore.Boards w, float u, float wide)
        {
            Heading(on, "말 걸어 볼 선수", 0f, u, wide);
            float y = 52f;
            foreach (var r in w.Talk)
            {
                Rule(on, y, u, wide);
                var (back, ink) = r[0] == "칭찬" ? (Pc(36, 128, 76), Color.white) : r[0] == "격려" ? (Pc(243, 198, 74), Pc(26, 10, 42)) : (Pc(196, 54, 68), Color.white);
                if (_wall.Plain) Say(on, r[0], 18f, y + 40f, 60f, 22f, r[0] == "칭찬" ? _wall.Good : r[0] == "격려" ? _wall.Muted : _wall.Bad, u);   // a word in its colour, no plate
                else
                {
                    var tag = Fill(on, 18f * u, (y + 23f) * u, 56f * u, 34f * u, back); Round(tag, 6f * u);
                    Say(tag, r[0], 0f, 17f, 56f, 20f, ink, u, TextAnchor.MiddleCenter);
                }
                float figure = r[3].Length == 0 ? 0f : 76f, room = wide - 87f - 18f - figure;
                Say(on, r[1], 87f, y + 27f, room, 25f, _wall.Text, u);
                Say(on, r[2], 87f, y + 57f, room, 20f, _wall.Muted, u);
                if (figure > 0f) Say(on, r[3], wide - 18f - figure, y + 40f, figure, 29f, _wall.Text, u, TextAnchor.MiddleRight);
                y += 80f;
            }
        }

        private void TableBoard(VisualElement on, InFmMomentStore.Boards w, float u, float wide)
        {
            float y = 0f;
            if (w.Rows != null)
            {
                Heading(on, "지금 순위", y, u, wide);
                if (w.Note != null)
                {
                    float at = 30f + BoardWide("지금 순위") * 23f, span = BoardWide(w.Note) * 20f + 24f;
                    var pill = Fill(on, at * u, (y + 10f) * u, span * u, 34f * u, _wall.Chip); Round(pill, 6f * u);
                    Say(pill, w.Note, 0f, 17f, span, 20f, _wall.ChipInk, u, TextAnchor.MiddleCenter);
                }
                y += 52f;
                foreach (var r in w.Rows)
                {
                    bool ours = r[3].Length > 0; Color ink = ours ? Color.white : _wall.Text;
                    if (ours) { int c = MomentClub(w.Club); Fill(on, 0f, y * u, wide * u, 53f * u, Pc((byte)(c >> 16), (byte)(c >> 8), (byte)c)); } else Rule(on, y, u, wide);
                    float move = r[3].Length > 1 ? 52f : 0f, name = wide - 64f - 18f - 72f - move;
                    Say(on, r[0], 18f, y + 26f, 40f, 24f, ink, u);
                    Say(on, r[1], 64f, y + 26f, name, 24f, ink, u);
                    if (move > 0f) Say(on, r[3], 64f + Mathf.Min(name, BoardWide(r[1]) * 24f + 8f), y + 26f, move, 20f, ink, u);
                    Say(on, r[2], wide - 90f, y + 26f, 72f, 24f, ink, u, TextAnchor.MiddleRight);
                    y += 53f;
                }
            }
            if (w.Records == null) return;
            Heading(on, "오늘 나온 기록", y, u, wide); y += 52f;
            foreach (var r in w.Records)
            {
                Rule(on, y, u, wide);
                Say(on, r[0], 18f, y + 26f, 44f, 29f, _wall.Plain ? _wall.Accent : _wall.Chip, u);
                Say(on, r[1], 64f, y + 26f, wide - 82f, 24f, _wall.Text, u);
                y += 53f;
            }
        }

        private void PaperBoard(VisualElement on, InFmMomentStore.Boards w, float u, float wide)
        {
            Color ink = Pc(23, 19, 13);
            Say(on, "경기 속보", 18f, 27f, 150f, 21f, ink, u); Say(on, "1면", wide - 68f, 27f, 50f, 21f, ink, u, TextAnchor.MiddleRight);
            Fill(on, 18f * u, 45f * u, (wide - 36f) * u, Mathf.Max(2f, 3f * u), ink);
            float room = wide - 36f, size = 39f; int heads = Mathf.Min(2, w.Paper.Length);
            for (int i = 0; i < heads; i++) size = Mathf.Min(size, room / Mathf.Max(1f, BoardWide(w.Paper[i])));
            for (int i = 0; i < heads; i++) Say(on, w.Paper[i], 18f, 84f + 45f * i, room, size, ink, u);
            if (w.Paper.Length < 3) return;
            string line = ""; float y = 176f; int lines = 0;
            foreach (var word in w.Paper[2].Split(' '))
            {
                string more = line.Length == 0 ? word : line + " " + word;
                if (line.Length > 0 && lines < 2 && BoardWide(more) * 21f > room) { Say(on, line, 18f, y, room, 21f, Pc(74, 67, 53), u); y += 31f; lines++; more = word; }
                line = more;
            }
            Say(on, line, 18f, y, room, 21f, Pc(74, 67, 53), u);
        }

        private void NextLine(VisualElement on, InFmMomentStore.Boards w, float u, float wide)
        {
            const float Lead = 150f, Pad = 34f; int n = w.Next.Length;
            Say(on, "다음 경기", Pad, 36f, Lead - 20f, 27f, _wall.Accent, u);
            float each = 0f, room = wide - 2f * Pad - Lead; foreach (var t in w.Next) each += BoardWide(t);
            float one = (room - 60f * (n - 1)) / Mathf.Max(1f, each), size = Mathf.Min(27f, one);
            bool twice = size < 20f;   // two lines in each part, then
            if (twice) { each = 0f; foreach (var t in w.Next) each += Halves(t) is var (a, b) ? Mathf.Max(BoardWide(a), BoardWide(b)) : BoardWide(t); size = Mathf.Min(22f, (room - 60f * (n - 1)) / Mathf.Max(1f, each)); }
            float gap = n > 1 ? Mathf.Min(260f, (room - each * size) / (n - 1)) : 0f, x = Pad + Lead;
            for (int i = 0; i < n; i++)
            {
                var cut = twice ? Halves(w.Next[i]) : null;
                float w1 = (cut is var (top, foot) ? Mathf.Max(BoardWide(top), BoardWide(foot)) : BoardWide(w.Next[i])) * size;
                if (i > 0) Fill(on, (x - gap / 2f) * u, 18f * u, Mathf.Max(1f, 2f * u), 36f * u, _wall.Plain ? _wall.Line : new Color(1f, 1f, 1f, .2f));
                if (cut is var (first, second)) { Say(on, first, x, 23f, w1 + 8f, size, _wall.Text, u); Say(on, second, x, 49f, w1 + 8f, size, _wall.Text, u); }
                else Say(on, w.Next[i], x, 36f, w1 + 8f, size, _wall.Text, u);
                x += w1 + gap;
            }
        }
    }
}
