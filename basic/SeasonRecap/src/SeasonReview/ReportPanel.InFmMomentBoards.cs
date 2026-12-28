using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // wall-sheet-v1 (jacob 12-27 on the six boards of moment-boards-v1: "위한장 + 아래한줄", "좀더 디자인적으로는 다듬어", "오버레이 테마맞추면 거기따라가게",
    // picked "왼쪽 벽에"): what hangs in the dressing room during FM's team talk is one sheet on the left wall (his photo, his rating, the result)
    // and one line under the talk (whom to praise, whom to lift, the next match). The page writes the words once (live/mod-moment.js boards()),
    // BoardArt.Wall.cs paints both in the worn set, here they get a place and stand still. The sheet never lies over FM's panels, its buttons or
    // the chat, and only its own two buttons take the mouse. A bought win or MOM scene plays in its place first (ReportPanel.InFmMomentWall.cs).
    internal sealed partial class ReportPanel
    {
        private sealed class BoardPiece { internal LabPart Part; internal Texture2D Tex; internal Task<BoardArt.Picture> Job; internal string Made = "", Asked = ""; internal Rect At; internal DateTime UpAt; internal bool Still; }

        private sealed class BoardView
        {
            internal InFmMomentStore.Boards Words; internal BoardArt.WallWords Said; internal Task<(BoardArt.Picture Face, BoardArt.Picture Crest)> Pictures;
            internal GameObject Host; internal PanelSettings Own; internal VisualElement Root;
            internal readonly BoardPiece Sheet = new(), Line = new(); internal readonly List<object> Kept = new(); internal Button Close, Off;
            internal HoverSet Hover; internal Rect Talked; internal string Plan; internal DateTime LookAt, AwayAt = DateTime.MinValue, SeenAt; internal float Q; internal bool Failed;
        }

        private const float WallSheetW = 420f, SheetLeast = 260f;   // in units of the mockup; in real pixels

        private BoardView _boards; private bool _boardCloseAsk, _boardOffAsk;

        private void TickBoards(DateTime now)
        {
            var words = InFmMomentStore.Wall; var v = _boards;
            if (v == null)
            {
                if (words == null || !MomentTalk || _open || now < _momentShutUntil || InFmMomentStore.Count > 0 || BoardsWait()) return;
                if (InFmCfg.MomentIsOff("wall")) { InFmMomentStore.TakeDown(); return; }
                _boards = v = new BoardView { Words = words, SeenAt = now }; ReadBoards(v);
            }
            if (_boardCloseAsk || _boardOffAsk)
            {
                bool off = _boardOffAsk; _boardCloseAsk = _boardOffAsk = false;
                if (off) InFmCfg.QueueMomentOff("wall");
                Plugin.L.LogInfo("[moment] the sheet " + (off ? "switched off by the user" : "closed (×)"));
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
                bool young = (now - v.SeenAt).TotalSeconds < 2;
                v.LookAt = now.AddMilliseconds(young ? 250 : 1000);
                if (!BoardsWait()) PlanBoards(v, now, young);
            }
            HangPiece(v, v.Sheet, now, 0f); if (_boards == v) HangPiece(v, v.Line, now, .12f);
        }

        // The posters choose their places first.
        private bool BoardsWait() => _moment is { Hangs: true } m && m.Form != MomentForm.Wall && !m.Talk;
        // A bought scene has the place of the sheet, or is about to take it.
        private bool SheetWaits() => _moment is { Hangs: true } || InFmMomentStore.Count > 0;

        private void DropBoards(bool forGood = false)
        {
            var v = _boards; _boards = null;
            if (forGood) InFmMomentStore.TakeDown();
            if (v == null) return;
            try { if (v.Hover != null) _hovSets.Remove(v.Hover); } catch (Exception) { }
            try { if (v.Host != null) UnityEngine.Object.Destroy(v.Host); } catch (Exception) { }
            try { if (v.Own != null) UnityEngine.Object.Destroy(v.Own); } catch (Exception) { }
            DropBandTexture(ref v.Sheet.Tex); DropBandTexture(ref v.Line.Tex);
            if (_artBoard == null && _artGoal == null && _voice == null) _artLetters = null;
        }

        private void ReadBoards(BoardView v)
        {
            var w = v.Words; var man = w.Man;
            v.Said = new()
            {
                Us = w.Us, Them = w.Them, Club = MomentClub(w.Club), Line = w.Line, Comp = w.Comp, Cells = w.Cells?.ToArray() ?? Array.Empty<string[]>(),
                Label = man?[0] ?? "", Man = man?[1] ?? "", Rate = man?[2] ?? "", Stats = man?[3] ?? ""
            };
            v.Pictures = Task.Run(() =>   // System and Core only on this worker
            {
                static BoardArt.Picture One(byte[] bytes, int most)
                {
                    if (bytes == null) return default;
                    try { var p = ArtworkPixels.Decode(new ArtworkImage("image/png", new Lazy<byte[]>(() => bytes)), most); var one = new BoardArt.Picture { W = p.Width, H = p.Height, Rgba = p.Rgba }; BoardArt.Turn(one); return one; }
                    catch (Exception) { return default; }   // a sheet without that picture is still a sheet
                }
                return (One(w.Face, 512), One(w.Crest, 256));
            });
        }

        // Where the two go now. Only when that or the worn set differs from what hangs there is anything painted again.
        private void PlanBoards(BoardView v, DateTime now, bool young)
        {
            if (v.Failed || !v.Pictures.IsCompleted) return;
            var talk = v.Talked;
            if ((young || talk.width <= 0f) && !PanelWatch.TalkBox(out talk)) return;
            if (Mathf.Abs(talk.x - v.Talked.x) + Mathf.Abs(talk.xMax - v.Talked.xMax) + Mathf.Abs(talk.yMax - v.Talked.yMax) > .006f) v.Talked = talk; else talk = v.Talked;
            var room = new WallRoom(talk); float q = room.Q, k = room.Px;
            var (face, crest) = v.Pictures.Result; bool photo = face.Rgba != null && v.Said.HasMan;
            var sheet = default(Rect); var line = default(Rect);
            if (!SheetWaits())
            {   // the left wall; without his photo when the chat leaves less room there, the right wall last
                bool Try(bool right, bool full)
                {
                    float wide = Mathf.Min(WallSheetW * q, (right ? 1f - talk.xMax : talk.x) * room.W - 2f * room.Gap);
                    return wide * k >= SheetLeast && WallSpot(room, right, BoardArt.SheetHeight(v.Said, full) / BoardArt.SheetW, PosterTop * q, out sheet, wide);
                }
                if (!Try(false, photo) && photo && Try(false, false)) photo = false;
                else if (sheet.width <= 0f && !Try(true, photo)) sheet = default;
            }
            if (v.Said.Cells.Length > 0 && !(_moment is { Playing: true } band && band.Form != MomentForm.Wall))   // the thin band of a scene has that place
            {
                line = new Rect(talk.x * room.W, talk.yMax * room.H + 18f * q, talk.width * room.W * (v.Said.Cells.Length == 1 ? .5f : 1f), 88f * q);
                if (line.yMax > room.H - 6f * q || ChatOver(line.x / room.W, line.y / room.H, line.width / room.W, line.height / room.H)) line = default;
            }
            string Px(Rect r) => r.width <= 0f ? "-" : Mathf.RoundToInt(r.x * k) + "," + Mathf.RoundToInt(r.y * k) + "," + Mathf.RoundToInt(r.width * k);
            var look = PieceLook("goal"); string id = look.Concept ? look.Id : ""; int cloth = look.Concept ? ClothOf(look) : 0;
            string wear = id + cloth.ToString("x6"), plan = wear + "|" + Px(sheet) + (photo ? "p|" : "|") + Px(line) + "|" + Screen.width + "x" + Screen.height;
            if (plan == v.Plan) return;
            v.Plan = plan; v.Q = q;
            if (v.Host == null)
            {
                var (host, root, _) = CreateDocument(OwnName + "InFmMomentBoards", 2.78f, out var own);
                v.Host = host; v.Own = own; root.pickingMode = PickingMode.Ignore; v.Root = BandBox(root);
            }
            BandRect(v.Root, 0f, 0f, room.W, room.H);
            var said = v.Said; var letters = ArtLetters(); var tone = id.Length > 0 ? BoardArt.Wear(id, cloth) : null; var his = photo ? face : default;
            Ask(v.Sheet, sheet, wear + Mathf.RoundToInt(sheet.width * k) + (photo ? "p" : ""), async () => BoardArt.Lay((await letters.ConfigureAwait(false)).WallSheet(said, tone, cloth, his, crest, sheet.width * k / BoardArt.SheetW)));
            Ask(v.Line, line, wear + Mathf.RoundToInt(line.width * k) + "x" + Mathf.RoundToInt(line.height * k), async () => BoardArt.Lay((await letters.ConfigureAwait(false)).WallLine(said, tone, cloth, line.width * BoardArt.WallLineH / line.height, line.height * k / BoardArt.WallLineH)));
            SeatBoardButtons(v);
            Plugin.L.LogInfo("[moment] the dressing room: " + plan + ", talk " + talk);
        }

        private void Ask(BoardPiece p, Rect at, string key, Func<Task<BoardArt.Picture>> paint)
        {
            p.At = at;
            if (at.width <= 0f) { if (p.Part != null) SetScorerDisplay(p.Part.Box, false); p.UpAt = default; return; }
            if (p.Tex != null) PutPiece(p);
            if (key == p.Asked) return;
            p.Asked = key; p.Job = Task.Run(paint);
        }

        private static void PutPiece(BoardPiece p)
        {   // on whole pixels, as large as it was painted
            float k = PpPanelScale(); BandRect(p.Part.Box, Mathf.Round(p.At.x * k) / k, Mathf.Round(p.At.y * k) / k, p.Tex.width / k, p.Tex.height / k);
        }

        // Takes a finished picture, lets it come down onto the wall once, and leaves it alone after that.
        private void HangPiece(BoardView v, BoardPiece p, DateTime now, float wait)
        {
            if (p.Job is { IsCompleted: true } job)
            {
                p.Job = null;
                if (!job.IsCompletedSuccessfully) { v.Failed = true; Plugin.L.LogWarning("[moment] the dressing-room sheet stays away: " + job.Exception?.GetBaseException().Message); DropBoards(true); return; }
                var fresh = ArtTexture(job.Result); var old = p.Tex; p.Tex = fresh; p.Made = p.Asked;
                if (p.Part == null) { p.Part = LabBox(v.Root); p.Part.Pose(0f, 0f, 0f); }
                SetPicture(p.Part.Box, fresh); DropBandTexture(ref old); PutPiece(p); SeatBoardButtons(v);
            }
            if (p.Part == null || p.At.width <= 0f || p.Made != p.Asked) return;
            if (p.UpAt == default) { p.UpAt = now; p.Still = false; SetScorerDisplay(p.Part.Box, true); SeatBoardButtons(v); }
            if (p.Still) return;
            float on = Mathf.Clamp01(((float)(now - p.UpAt).TotalSeconds - wait) / PosterDrop), eased = 1f - (1f - on) * (1f - on) * (1f - on);
            p.Part.Pose(0f, (1f - eased) * -26f * v.Q, on); p.Still = on >= 1f;
        }

        // The × in the corner of the sheet, "장면 끄기" beside it only under the mouse. While a poster hangs there it has its own; the line alone carries them at its right end.
        private void SeatBoardButtons(BoardView v)
        {
            var p = v.Sheet.Tex != null && v.Sheet.At.width > 0f ? v.Sheet : _moment is { Hangs: true } ? null : v.Line;
            if (v.Close == null)
            {
                if (p?.Tex == null) return;
                v.Off = MomentButton(p.Part.Box, v.Kept, SceneWords.Say("장면 끄기"), () => _boardOffAsk = true); v.Close = MomentButton(p.Part.Box, v.Kept, "×", () => _boardCloseAsk = true);
                v.Hover = HoverReveal(p.Part.Box, v.Off);
            }
            SetScorerDisplay(v.Close, p?.Tex != null); if (p?.Tex == null) { SetScorerDisplay(v.Off, false); return; }
            SetScorerDisplay(v.Off, true);
            var on = p.Part.Box; on.Add(v.Off); on.Add(v.Close); v.Hover.Box = on;
            float q = v.Q, k = PpPanelScale(), side = Mathf.Max(30f * q, 22f / k), font = Mathf.Max(17f * q, 12f / k), offW = Mathf.Max(96f * q, font * (MomentArt.Em(v.Off.text) + 1.6f)), wide = p.Tex.width / k;
            float right = p == v.Sheet ? wide - 12f * q : wide + 8f * q + side, top = p == v.Sheet ? 12f * q : 0f;
            BandRect(v.Close, right - side, top, side, side); BandRect(v.Off, right - side - 8f * q - offW, p == v.Sheet ? top : -side - 6f * q, offW, side);
            v.Close.style.fontSize = new StyleLength(side * .72f); v.Off.style.fontSize = new StyleLength(font);
            Round(v.Close, 7f * q); Round(v.Off, 7f * q);
        }

        // ---- the poster of a title (HeroPoster) writes with FM's own letters ----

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
    }
}
