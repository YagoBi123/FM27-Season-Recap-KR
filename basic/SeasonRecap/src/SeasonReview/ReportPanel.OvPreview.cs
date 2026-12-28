using System;
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // ov-preview-v1 (jacob 12-23 "오버레이설정은 저거 누르면 어떤식으로바뀌는지 보여주는화명넣자"): the right side of the in-FM settings window.
    // What the pointer is on is lit on a small screen, shown as it looks in the theme, and told in one line. A theme or a goal scene
    // is shown before it is picked. The pictures are small files of our own painters (dev/boardart/looks), read one at a time when wanted.
    internal sealed partial class ReportPanel
    {
        private const float OvsPane = 304f, OvsPicW = 624f, OvsPicH = 372f, OvsSceneW = 300f, OvsSceneH = 66f;

        // Where a piece stands on the screen, in hundredths (left, top, width, height), and what it is. The same places as the web window's.
        private static readonly (string Id, string Name, float X, float Y, float W, float H, bool Rare, string Say, string When)[] OvsMap = {
            ("board", "정보판", 33, 4, 34, 15, false, "순위, 흐름, 기록이 돌아가며 나와요. 상자는 그대로 있고 안의 내용만 바뀌어요.", "경기 내내"),
            ("scorer", "득점 카드", 2, 17, 27, 22, false, "넣은 선수의 시즌 기록과 이 골의 의미를 보여 줘요.", "골이 들어간 뒤"),
            ("cap", "비서", 33, 21, 34, 11, false, "지금 볼 만한 것을 한마디로 알려 줘요. 상자는 그대로 있고 말만 바뀌어요.", "경기 내내"),
            ("goal", "골 장면", 33, 42, 34, 17, false, "가운데에 크게 나와요. 켜 두면 FM의 골 자막 대신 득점 선수와 도움 선수를 여기서 보여 줘요.", "골이 들어가면"),
            ("info", "경기 기록", 74, 14, 24, 21, false, "점유율, 슈팅, 기대 득점을 작은 표로 계속 보여 줘요. 정보판과 겹치면 꺼도 돼요.", "경기 내내"),
            ("pp", "선수 기록", 74, 38, 24, 40, false, "뛰는 선수의 평점과 체력을 표로 계속 보여 줘요.", "경기 내내"),
            ("subcard", "교체 카드", 2, 60, 27, 15, true, "들어온 선수와 나간 선수를 나란히 보여 줘요.", "교체할 때"),
            ("mcard", "경기 카드", 74, 14, 24, 23, true, "점수와 주요 기록을 한 장으로 정리해요.", "하프타임과 경기 끝"),
            ("notice", "짧은 알림", 2, 44, 27, 12, true, "부상, 기록 경신, 다른 구장 소식을 한 줄로 알려 줘요.", "일이 생겼을 때"),
            ("pktrack", "승부차기", 33, 64, 34, 13, true, "누가 넣고 놓쳤는지 차례대로 보여 줘요.", "승부차기 때")
        };
        // The parts of a theme picture: board, 비서, scorer card, records box.
        private static readonly Dictionary<string, Rect> OvsCuts = new() {
            ["board"] = new Rect(12, 12, 600, 104), ["cap"] = new Rect(12, 122, 600, 70), ["scorer"] = new Rect(12, 203, 372, 157), ["info"] = new Rect(400, 203, 212, 137)
        };

        private sealed class OvsPreview
        {
            internal VisualElement Box; internal readonly List<object> Events = new();
            internal string Piece = "board", Theme, Scene, Note, Seat;   // Theme, Scene, Seat (cap.where): what the pointer is on, null = what is worn
            internal bool Dirty = true, Whole;
            internal string Want, Have; internal Texture2D Tex; internal Task<ArtworkPixels> Job; internal string JobFor;
        }

        /// <summary>The pointer came over a control: show what it is about. Nothing is saved.</summary>
        private void OvsHover(OvsView v, VisualElement b, string piece, string theme = null, string scene = null, bool whole = false, string note = null, string seat = null)
        {
            var cb = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(new Action<PointerEnterEvent>(_ =>
            {
                var p = v.Pre;
                if (!ReferenceEquals(_ovs, v) || p.Piece == piece && p.Theme == theme && p.Scene == scene && p.Whole == whole && p.Note == note && p.Seat == seat) return;
                p.Piece = piece; p.Theme = theme; p.Scene = scene; p.Whole = whole; p.Note = note; p.Seat = seat; p.Dirty = true;
            }));
            b.RegisterCallback(cb, TrickleDown.NoTrickleDown);
            v.Events.Add(cb);
        }

        private void OvsPreviewStart(OvsView v)
        {
            v.Pre.Piece = "board"; v.Pre.Theme = v.Pre.Scene = v.Pre.Note = v.Pre.Seat = null; v.Pre.Whole = v.Tab == 1;
        }

        /// <summary>Where the 비서 stands (cap.where): the place the pointer is on, else the saved one.</summary>
        private static string OvsSeat(OvsPreview p) => p.Seat ?? InFmCfg.GetStr("cap", "where", "board");
        private static string OvsWorn => InFmCfg.SetId ?? "muk";
        /// <summary>The scene that plays: the picked one, else the theme's own, else the first look.</summary>
        private static string OvsSceneOf(string scene, string theme) => !string.IsNullOrEmpty(scene) ? scene : ConceptArt.Known(theme) ? theme : "muk";

        private void TickOvsPreview(OvsView v)
        {
            var p = v.Pre;
            if (p.Job?.IsCompleted == true)
            {
                var job = p.Job; p.Job = null;
                if (job.IsCompletedSuccessfully && job.Result is { } px && p.JobFor == p.Want)
                {
                    var tex = BakeLabPixels(px.Width, px.Height, px.Rgba);
                    if (tex != null) { DropBandTexture(ref p.Tex); p.Tex = tex; p.Dirty = true; }
                }
                p.Have = p.JobFor;   // a picture that cannot be read is not asked for again until another was
            }
            if (p.Dirty) { p.Dirty = false; PaintOvsPreview(v); }
            if (p.Want == null || p.Want == p.Have || p.Job != null) return;
            string want = p.JobFor = p.Want;
            try { Plugin.LoadArtworkDecoder(); } catch (Exception) { p.Have = want; return; }
            p.Job = Task.Run(() =>   // System and SeasonReview.Core only on this worker
            {
                using var file = typeof(BoardArt).Assembly.GetManifestResourceStream("SeasonReview.infm." + want + ".jpg");
                if (file == null) return null;
                using var all = new MemoryStream(); file.CopyTo(all);
                return ArtworkPixels.Decode(new ArtworkImage("image/jpeg", new Lazy<byte[]>(all.ToArray())), 1024);
            });
        }

        private static void DropOvsPreview(OvsView v)
        {
            v.Pre.Job = null; v.Pre.Events.Clear(); DropBandTexture(ref v.Pre.Tex);
        }

        private void PaintOvsPreview(OvsView v)
        {
            var p = v.Pre; float u = v.U;
            p.Box?.RemoveFromHierarchy(); p.Events.Clear();
            var b = p.Box = QuickBox(v.Box, u, OvsW, 0, OvsPane, OvsH);
            b.style.backgroundColor = new StyleColor(P4Rgb(0x0C131B));
            b.SendToBack();
            string theme = p.Theme ?? OvsWorn; var look = InFmLook.FromName(theme, out _);
            QuickLabel(b, u, 16, 0, 200, 44, "미리 보기", 14, QuickText);
            OvsScreen(v, b, look);
            var at = Array.Find(OvsMap, m => m.Id == p.Piece);
            // the picture
            var frame = QuickBox(b, u, 16, 204, 272, 164); frame.style.backgroundColor = new StyleColor(P4Rgb(0x2C5A34)); frame.style.overflow = _hidden; Round(frame, 6 * u);
            bool scene = p.Piece == "goal", one = !p.Whole && (p.Piece is "board" or "cap") && OvsSeat(p) == "one";   // board-one-v1: both on one plate
            p.Want = v.Tab == 2 ? null : scene ? "ovscene-" + OvsSceneOf(p.Scene ?? InFmCfg.GetStr("goal", "scene", ""), theme) : one ? "ovone" : p.Whole || OvsCuts.ContainsKey(p.Piece) ? "ovlook-" + theme : null;
            bool face = p.Piece == "cap" && p.Scene == "photo";
            if (face && OwnPhoto)
            {
                var ring = QuickBox(frame, u, 70, 16, 132, 132); ring.style.overflow = _hidden; Round(ring, 66 * u); P4Border(ring, 4 * u, look.Accent); SetPicture(ring, _ownFaceTex);
            }
            else if (face) QuickLabel(frame, u, 20, 57, 232, 50, "아직 사진이 없어요", 14, QuickText, true);
            else if (v.Tab == 2) OvsTimeline(frame, u, p.Piece);
            else if (p.Want == null) OvsSketch(frame, u, p.Piece, look);
            else if (p.Tex != null && p.Have == p.Want)
            {
                float w = scene ? OvsSceneW : one ? 588f : OvsPicW, h = scene ? OvsSceneH : one ? 146f : OvsPicH;
                var cut = scene || one || p.Whole ? new Rect(0, 0, w, h) : OvsCuts[p.Piece];
                float k = Mathf.Min((p.Whole && !scene ? 272f : 260f) / cut.width, (p.Whole && !scene ? 164f : 152f) / cut.height);
                var clip = QuickBox(frame, u, (272f - cut.width * k) / 2f, (164f - cut.height * k) / 2f, cut.width * k, cut.height * k); clip.style.overflow = _hidden;
                SetPicture(QuickBox(clip, u, -cut.x * k, -cut.y * k, w * k, h * k), p.Tex);
            }
            // name, state, one or two lines
            bool on = InFmCfg.PieceOn(p.Piece); string name = p.Whole ? OvsName(OvsThemes, theme) + " 테마" : one ? "정보판 + 비서" : p.Piece == "cap" && p.Scene == "photo" ? "비서 사진" : at.Name;
            QuickLabel(b, u, 16, 373, 190, 26, name, 15, QuickText);
            string state = p.Whole ? theme == OvsWorn ? "쓰는 중" : "" : on ? "켜짐" : "꺼짐";
            if (state != "") { var chip = QuickLabel(b, u, 236, 377, 52, 20, state, 11.5f, on || p.Whole ? QuickInk : QuickMute, true); chip.style.backgroundColor = new StyleColor(P4Rgb(on || p.Whole ? 0xFFCA64 : 0x273644)); Round(chip, 10 * u); }
            string say = p.Note ?? (p.Whole ? "모든 창이 한 번에 이 모양으로 바뀌어요. 글자 크기와 자리는 그대로예요." : one ? "정보판과 비서 말이 한 판에 나와요. 테마를 쓰면 그 색으로 바뀌어요." : at.Say);
            var words = QuickLabel(b, u, 16, 399, 272, 50, say, 12.2f, QuickMute);
            words.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal); words.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.UpperLeft);
            QuickLabel(b, u, 16, 457, 272, 24, p.Whole ? "이름과 숫자는 예시예요" : at.When + "  ·  이름과 숫자는 예시예요", 11.2f, QuickMute);
        }

        private static string OvsName((string Id, string Name)[] list, string id) { int i = Array.FindIndex(list, x => x.Id == id); return i < 0 ? "" : list[i].Name; }

        // A small screen with every piece where it first stands. The one meant is lit; a press switches a piece, as its row does.
        private void OvsScreen(OvsView v, VisualElement b, InFmLook look)
        {
            const float W = 272f, H = 153f; float u = v.U; var p = v.Pre; string seat = OvsSeat(p);
            var map = QuickBox(b, u, 16, 42, W, H); map.style.backgroundColor = new StyleColor(P4Rgb(0x2D7243)); map.style.overflow = _hidden; Round(map, 6 * u);
            QuickBox(map, u, 0, 0, W, H * .13f).style.backgroundColor = new StyleColor(P4Rgb(0x2A3342));
            QuickLabel(map, u, 6, 2, 60, 15, "FM 점수판", 9f, QuickMute); QuickLabel(map, u, W - 50, 2, 46, 15, "FM 버튼", 9f, QuickMute);
            foreach (var m in OvsMap)
            {
                bool lit = !p.Whole && m.Id == p.Piece, on = InFmCfg.PieceOn(m.Id);
                if (m.Rare && !lit || m.Id == "info" && p.Piece == "mcard") continue;
                float x = m.X / 100f * W, y = m.Y / 100f * H, w = m.W / 100f * W, h = m.H / 100f * H;
                if (m.Id == "cap" && seat == "one") y = .19f * H;   // joined: right under the board, one plate
                else if (m.Id == "cap" && seat == "solo") { x = .27f * W; y = .8f * H; w = .46f * W; }
                var box = QuickBox(map, u, x, y, w, h); Color ground = look.Bg; ground.a = 1f;
                box.style.backgroundColor = new StyleColor(ground); box.style.opacity = new StyleFloat(on || lit ? 1f : .38f); Round(box, 3 * u);
                P4Border(box, (lit ? 2.4f : 1f) * u, lit ? Color.white : on ? look.Accent : look.Dim);
                string time = v.Tab == 2 ? OvsSeconds(m.Id) : null;
                QuickLabel(box, u, 0, -1, w - 3, h, time == null ? m.Name : m.Name + " " + time, h < 18f ? 9.4f : 10.2f, look.Text, true);
                string id = m.Id;
                box.pickingMode = PickingMode.Position;
                var cb = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(new Action<PointerDownEvent>(e =>
                {
                    if (e.button != 0 || !ReferenceEquals(_ovs, v) || !GameHasFocus()) return;
                    e.StopPropagation(); p.Piece = id; p.Theme = p.Scene = p.Note = p.Seat = null; p.Whole = false; p.Dirty = true;
                    if (v.Tab == 0) OvsSave(v, (id + ".on", !InFmCfg.PieceOn(id)));
                }));
                box.RegisterCallback(cb, TrickleDown.TrickleDown); p.Events.Add(cb);
            }
        }

        private static string OvsSeconds(string piece)
        {
            foreach (var t in OvsTimes)
            {
                int dot = t.Key.IndexOf('.');
                if (t.Key.Substring(0, dot) == piece) return Math.Clamp(InFmCfg.GetInt(piece, t.Key.Substring(dot + 1), t.Start), t.Least, t.Most) + "초";
            }
            return null;
        }

        // 시간: how long each piece stays, side by side, on one scale of 40 seconds.
        private void OvsTimeline(VisualElement frame, float u, string piece)
        {
            frame.style.backgroundColor = new StyleColor(P4Rgb(0x14202C));
            for (int i = 0; i < OvsTimes.Length; i++)
            {
                string id = OvsTimes[i].Key.Substring(0, OvsTimes[i].Key.IndexOf('.')), time = OvsSeconds(id); int n = int.Parse(time.TrimEnd('초')); float y = 9 + i * 25; bool lit = id == piece;
                QuickLabel(frame, u, 10, y, 62, 22, Array.Find(OvsMap, m => m.Id == id).Name, 11.5f, lit ? QuickText : QuickMute);
                var rail = QuickBox(frame, u, 74, y + 7, 150, 8); rail.style.backgroundColor = new StyleColor(P4Rgb(0x273644)); Round(rail, 4 * u);
                var bar = QuickBox(rail, u, 0, 0, 150f * n / 40f, 8); bar.style.backgroundColor = new StyleColor(P4Rgb(lit ? 0xFFCA64 : 0x5C7A96)); Round(bar, 4 * u);
                QuickLabel(frame, u, 226, y, 42, 22, time, 11.8f, lit ? QuickText : QuickMute, true);
            }
        }

        // The pieces that come only now and then have no picture file: a plain drawing in the theme's colours.
        private void OvsSketch(VisualElement frame, float u, string piece, InFmLook look)
        {
            Color ground = look.Bg; ground.a = 1f; bool tall = piece == "pp", line = piece is "notice" or "pktrack";
            float w = line ? 236f : 220f, h = tall ? 142f : line ? 54f : 96f;
            var card = QuickBox(frame, u, (272f - w) / 2f, (164f - h) / 2f, w, h); card.style.backgroundColor = new StyleColor(ground); card.style.overflow = _hidden; Round(card, 5 * u);
            QuickBox(card, u, 0, 0, 4, h).style.backgroundColor = new StyleColor(look.Accent);
            void Say(float x, float y, float wide, string text, float font, Color ink, bool mid = false) => QuickLabel(card, u, x, y, wide, font * 1.7f, text, font, ink, mid);
            switch (piece)
            {
                case "pp":
                    Say(14, 4, 100, "선수", 11, look.Dim); Say(118, 4, 40, "평점", 11, look.Dim, true); Say(160, 4, 52, "체력", 11, look.Dim, true);
                    string[] men = { "Kim", "Araki", "Lund", "Clarke", "Bennett" }; string[] marks = { "8.4", "7.6", "7.1", "6.8", "6.2" }; int[] fit = { 88, 81, 74, 69, 58 };
                    for (int i = 0; i < men.Length; i++)
                    {
                        float y = 25 + i * 22.5f; Say(14, y, 100, men[i], 12.5f, look.Text); Say(118, y, 40, marks[i], 12.5f, look.Text, true);
                        var rail = QuickBox(card, u, 164, y + 8, 44, 6); rail.style.backgroundColor = new StyleColor(look.Cell);
                        QuickBox(rail, u, 0, 0, 44f * fit[i] / 100f, 6).style.backgroundColor = new StyleColor(look.Accent);
                    }
                    break;
                case "subcard":
                    Say(16, 7, 150, "교체 63′", 11.5f, look.Dim); Say(16, 30, 180, "▲  Araki", 15, look.Text); Say(16, 59, 180, "▼  Clarke", 15, look.Dim);
                    break;
                case "mcard":
                    Say(16, 6, 188, "하프타임", 11.5f, look.Dim, true); Say(16, 24, 188, "우리 팀  2 : 1  상대 팀", 14.5f, look.Text, true);
                    Say(16, 53, 188, "58%   점유율   42%", 11.5f, look.Dim, true); Say(16, 72, 188, "14   슈팅   6", 11.5f, look.Dim, true);
                    break;
                case "notice":
                    Say(16, 6, 210, "다른 구장", 11, look.Dim); Say(16, 24, 210, "1위 팀이 실점했어요", 13.5f, look.Text);
                    break;
                default:
                    Say(16, 15, 60, "우리 4", 13.5f, look.Text); Say(178, 15, 50, "3 상대", 13.5f, look.Text);
                    for (int i = 0; i < 5; i++) { var dot = QuickBox(card, u, 80 + i * 19, 21, 12, 12); Round(dot, 6 * u); dot.style.backgroundColor = new StyleColor(i == 2 ? look.Cell : look.Accent); }
                    break;
            }
        }
    }
}
