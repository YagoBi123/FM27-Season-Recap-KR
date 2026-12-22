using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // goal-lab-v1 (jacob 12-22 "큰글자가 맘에드는데 어시가있으면 어시도나오게", "특별한것들은 추가 특별애니메이션"): the centre goal in the
    // data-lab look. One slanted plate with the word and the score rolling beside it. FM's own strip right below names the scorer and
    // the assister, so this scene does not (jacob 12-22 22:47 KST). Special goals play their own short scene first. It is a second
    // face of the GOAL band: the header, the saved place, the lifetime,
    // the VAR and the spoiler rules all stay in ReportPanel.InFmGoal.
    internal sealed partial class ReportPanel
    {
        private const float LabBoxW = 1240f, LabBoxH = 300f, LabSize = .86f, LabTop = 90f, LabSlant = .32f;
        private const int LabLetters = 16, LabBits = 14;

        private enum LabKind : byte { Goal, Against, Cancel, Hat, Many, Run, Two, Late, Back, Top, Count, Special }

        private static float LabPre(LabKind k) => k switch
        {
            LabKind.Hat => .95f, LabKind.Many => .75f, LabKind.Run => .8f, LabKind.Two => .7f, LabKind.Late => .85f,
            LabKind.Back => .8f, LabKind.Top => .85f, LabKind.Count => .8f, _ => 0f
        };

        // One moving part: writes only when its pose really changed.
        private sealed class LabPart
        {
            internal readonly VisualElement Box;
            private readonly IStyle _style;
            private float _x = float.NaN, _y, _s = float.NaN, _sy, _r, _o = -1f;
            internal static bool Still;   // an interop without transforms keeps the final layout, never a half-moved one
            internal LabPart(VisualElement box) { Box = box; _style = box.style; }

            internal void Pose(float x, float y, float opacity, float scale = 1f, float turn = 0f, float tall = float.NaN)
            {
                if (float.IsNaN(tall)) tall = scale;
                opacity = Mathf.Clamp01(opacity);
                if (_o != opacity) { _o = opacity; _style.opacity = new StyleFloat(opacity); }
                if (Still || opacity <= 0f) return;
                try
                {
                    if (_x != x || _y != y)
                    {
                        _x = x; _y = y;
                        _style.translate = new StyleTranslate(new Translate(new Length(x), new Length(y), 0f));
                    }
                    if (_s != scale || _sy != tall) { _s = scale; _sy = tall; _style.scale = new StyleScale(new Scale(new Vector3(scale, tall, 1f))); }
                    if (_r != turn) { _r = turn; _style.rotate = new StyleRotate(new Rotate(new Angle(turn, AngleUnit.Degree))); }
                }
                catch (Exception) { Still = true; }
            }
            internal void Hide() => Pose(0f, 0f, 0f);
        }

        private sealed class GoalLab
        {
            internal VisualElement Root;
            internal VisualElement CoverArt;
            internal LabPart Stage, Plate, Score, Shine, Cover, HomeCrest, AwayCrest, Dash, FoldBar, Tag, WordText, BigA, BigB, Sweep, Cut;
            internal LabPart[] Letters = new LabPart[LabLetters], Balls = new LabPart[3], Bars = new LabPart[5], Rows = new LabPart[2],
                Mins = new LabPart[4], Bits = new LabPart[LabBits], Digits = new LabPart[2];
            internal VisualElement[] LetterArt = new VisualElement[LabLetters], DigitBox = new VisualElement[2], DigitArt = new VisualElement[2];
            internal Label[] DigitText = new Label[2], RowText = new Label[2], MinText = new Label[4];
            internal Label TagText, Word, FoldText, BigAText, BigBText;
            internal Texture2D Red, Gold, Purple, Dark, Ball, Glint, Digit, GoalWord, WordArt, Team;
            internal Texture2D HomeShown, AwayShown;
            internal int TeamInk = -1;
            internal bool Ready;

            internal LabKind Kind;
            internal string Text = "", Marks = "", WordFor;
            internal Task<(string Text, int W, int H, byte[] Rgba, LabGlyph[] Map)> WordJob;
            internal LabGlyph[] GoalMap, WordMap;
            internal int WordW, WordH, GoalW, GoalH, Number, Letter;
            internal float U = 1f, PlateX, PlateW, PlateH, ScoreX, ScoreW, DigitH;
            internal int OldHome = -1, OldAway = -1, Home = -1, Away = -1;
            internal bool Settled, Folded;
            private readonly float[] _rolled = { float.NaN, float.NaN };
            internal long Serial = -1;

            internal void ForgetRoll() => _rolled[0] = _rolled[1] = float.NaN;
            internal void RollDigit(int i, float y)
            {
                if (_rolled[i] == y) return;
                _rolled[i] = y;
                DigitArt[i].style.top = y;   // inside its own clip box, and only for the 0.65 s of the roll
            }

            internal void Release()
            {
                DropBandTexture(ref Red); DropBandTexture(ref Gold); DropBandTexture(ref Purple); DropBandTexture(ref Dark);
                DropBandTexture(ref Ball); DropBandTexture(ref Glint); DropBandTexture(ref Digit);
                DropBandTexture(ref GoalWord); DropBandTexture(ref WordArt); DropBandTexture(ref Team);
                WordJob = null; Ready = false;
            }
        }

        private struct LabGlyph { internal int X, W; }

        private bool GoalLabStock => GoalPlateLook && _igBand?.Styled != true;
        private bool GoalLabOn => _igBand?.Lab?.Ready == true && (_igMode == IgMode.Moment || GoalLabStock);
        private long LabGoalKey => GoalEffectSerial * 10000L + _igHs * 100 + _igAs;   // one goal: fixture, rollback generation and score
        private float GoalBaseW() => GoalPlateLook ? PpPx(LabBoxW * LabSize) : PpPx(IgBandBoxW);
        private float GoalBaseH() => GoalPlateLook ? PpPx(LabBoxH * LabSize) : PpPx(IgBandBoxH);

        // ---- art (build queue only, except a rival colour and a special word) -----------------------------------------------

        // A slanted plate: three colours from the left, a soft shade downwards, two lighter cuts near the right end.
        private Texture2D BakeLabPlate(int a, int b, int c, int w = 420, int h = 96, float slant = LabSlant, bool cuts = true, float fade = .2f)
        {
            var art = new BandBitmap(w, h);
            var across = new int[w];
            for (int x = 0; x < w; x++)
            {
                float t = x / (w - 1f);
                across[x] = t < .6f ? GlassMix(a, b, t / .6f) : GlassMix(b, c, (t - .6f) / .4f);
            }
            for (int y = 0; y < h; y++)
            {
                float left = slant * (h - 1 - y), right = w - slant * y;
                float shade = fade * y / h;
                for (int x = Math.Max(0, (int)left - 1); x < Math.Min(w, (int)right + 1); x++)
                {
                    float cover = Mathf.Clamp01(Math.Min(x + 1 - left, right - x));
                    if (cover <= 0f) continue;
                    int ink = across[x];
                    if (cuts)
                    {
                        float d = x + slant * y - w * .8f;
                        if ((d > 0f && d < w * .035f) || (d > w * .06f && d < w * .07f)) ink = GlassMix(ink, 0xffffff, .16f);
                    }
                    if (y < 2) ink = GlassMix(ink, 0xffffff, .35f);
                    art.Run(y, x, x + 1, GlassMix(ink, 0x0a0312, shade), (byte)(cover * 255f + .5f));
                }
            }
            return art.Bake(this);
        }

        private Texture2D BakeLabBall()
        {
            const int N = 72;
            var art = new BandBitmap(N, N);
            for (int y = 0; y < N; y++)
                for (int x = 0; x < N; x++)
                {
                    float dx = x + .5f - N / 2f, dy = y + .5f - N / 2f, r = Mathf.Sqrt(dx * dx + dy * dy);
                    float cover = Mathf.Clamp01(N / 2f - 1f - r);
                    if (cover <= 0f) continue;
                    // One dark pentagon in the middle, five dark patches on the rim.
                    float turn = Mathf.Atan2(dx, -dy), step = Mathf.PI * 2f / 5f;
                    float near = Mathf.Repeat(turn + step / 2f, step) - step / 2f;
                    bool dark = r * Mathf.Cos(near) < N * .135f || (r > N * .37f && Mathf.Abs(Mathf.Repeat(turn, step) - step / 2f) < .3f);
                    int ink = dark ? 0x1a0628 : GlassMix(0xffffff, 0xb9aecb, Mathf.Clamp01((dx + dy) / N));
                    art.Run(y, x, x + 1, ink, (byte)(cover * 255f + .5f));
                }
            return art.Bake(this);
        }

        // Pretendard Black, slanted, 4 bit coverage at 120 px. Only System code: this also runs on a worker for a special word.
        private sealed class LabFont
        {
            internal const int H = 120, Top = 6, Low = 114;
            private readonly byte[] _raw;
            private readonly Dictionary<char, (int Adv, int Off, int W, int At)> _map = new();

            private LabFont(byte[] raw)
            {
                _raw = raw;
                int n = raw[3] | raw[4] << 8, at = 6 + n * 6, nibble = 0;
                for (int i = 0; i < n; i++)
                {
                    int p = 6 + i * 6, w = raw[p + 4];
                    _map[(char)(raw[p] | raw[p + 1] << 8)] = (raw[p + 2], (sbyte)raw[p + 3], w, at * 2 + nibble);
                    nibble += w * H; nibble += nibble & 1;
                }
            }

            internal static LabFont Load()
            {
                using var stream = typeof(ReportPanel).Assembly.GetManifestResourceStream("SeasonReview.infm.goal-glyphs.bin");
                if (stream == null) return null;
                using var deflate = new DeflateStream(stream, CompressionMode.Decompress);
                using var raw = new MemoryStream(470000);
                deflate.CopyTo(raw);
                var bytes = raw.ToArray();
                return bytes.Length > 6 && bytes[0] == 'G' && bytes[1] == 'L' && bytes[2] == '1' ? new LabFont(bytes) : null;
            }

            private float At(int start, int w, int x, int y)
            {
                if (x < 0 || y < 0 || x >= w || y >= H) return 0f;
                int i = start + y * w + x, b = _raw[i >> 1];
                return ((i & 1) == 0 ? b >> 4 : b & 15) / 15f;
            }

            private float Sample(int start, int w, float x, float y)
            {
                int x0 = (int)Math.Floor(x), y0 = (int)Math.Floor(y);
                float fx = x - x0, fy = y - y0;
                return (At(start, w, x0, y0) * (1 - fx) + At(start, w, x0 + 1, y0) * fx) * (1 - fy) +
                    (At(start, w, x0, y0 + 1) * (1 - fx) + At(start, w, x0 + 1, y0 + 1) * fx) * fy;
            }

            private void Draw(byte[] rgba, int width, int height, char c, float left, float top, float scale, int rgb)
            {
                var g = _map[c];
                int x0 = Math.Max(0, (int)left), x1 = Math.Min(width, (int)(left + g.W * scale) + 2);
                int y0 = Math.Max(0, (int)top), y1 = Math.Min(height, (int)(top + (Low - Top) * scale) + 2);
                for (int y = y0; y < y1; y++)
                    for (int x = x0; x < x1; x++)
                    {
                        float a = Sample(g.At, g.W, (x + .5f - left) / scale - .5f, (y + .5f - top) / scale - .5f + Top);
                        a = Math.Min(1f, Math.Max(0f, (a - .5f) * (.8f + .6f * scale) + .5f));   // enlarged edges stay crisp
                        if (a <= 0f) continue;
                        int i = ((height - 1 - y) * width + x) * 4;
                        float mine = a, was = rgba[i + 3] / 255f;
                        float sum = mine + was * (1f - mine);
                        for (int k = 0; k < 3; k++)
                            rgba[i + k] = (byte)((((rgb >> (16 - 8 * k)) & 255) * mine + rgba[i + k] * was * (1f - mine)) / sum + .5f);
                        rgba[i + 3] = (byte)(sum * 255f + .5f);
                    }
            }

            internal float Units(string text)
            {
                float n = 0;
                foreach (char c in text) n += c == ' ' ? 34 : _map.TryGetValue(c, out var g) ? g.Adv - 5 : 0;
                return n;
            }

            internal bool Has(string text)
            {
                foreach (char c in text) if (c != ' ' && !_map.ContainsKey(c)) return false;
                return text.Length is > 0 and <= LabLetters;
            }

            // White letters on their own soft drop shadow. The map gives each letter's slice, so every letter can fall alone.
            internal (string, int, int, byte[], LabGlyph[]) Word(string text, float scale, int ink)
            {
                int w = (int)((Units(text) + 30) * scale), h = (int)((Low - Top + 9) * scale);
                var rgba = new byte[w * h * 4];
                var map = new LabGlyph[text.Length];
                float x = 2f;
                for (int i = 0; i < text.Length; i++)
                {
                    char c = text[i];
                    if (c == ' ') { map[i] = new LabGlyph { X = (int)(x * scale), W = 0 }; x += 34; continue; }
                    var g = _map[c];
                    float left = Math.Max(0f, x + g.Off - 5);
                    map[i] = new LabGlyph { X = Math.Max(0, (int)(left * scale) - 1), W = (int)(g.W * scale) + 3 };
                    Draw(rgba, w, h, c, left * scale, 0f, scale, ink);
                    x += g.Adv - 5;
                }
                // Its own coverage pushed down, only where no letter is.
                int drop = (int)(7 * scale);
                for (int y = h - 1; y >= drop; y--)
                    for (int px = 0; px < w; px++)
                    {
                        int i = ((h - 1 - y) * w + px) * 4, up = ((h - 1 - y + drop) * w + px) * 4;
                        if (rgba[i + 3] != 0 || rgba[up + 3] < 128) continue;
                        rgba[i] = 10; rgba[i + 1] = 3; rgba[i + 2] = 18; rgba[i + 3] = 96;
                    }
                return (text, w, h, rgba, map);
            }

            // 0..9 below each other, for the rolling score.
            internal (int W, int H, byte[] Rgba) DigitStrip(float scale)
            {
                int w = (int)(96 * scale), cell = (int)((Low - Top) * scale), h = cell * 10;
                var rgba = new byte[w * h * 4];
                for (int d = 0; d < 10; d++)
                {
                    var g = _map[(char)('0' + d)];
                    Draw(rgba, w, h, (char)('0' + d), (w - g.W * scale) / 2f, d * cell, scale, 0xffffff);
                }
                return (w, h, rgba);
            }
        }

        // ---- build -----------------------------------------------------------------------------------------------------------

        private LabPart LabBox(VisualElement parent) => new(BandBox(parent));

        private LabPart LabLabel(VisualElement parent, out Label label, Color ink, bool slanted = false)
        {
            var text = label = BandLabel(parent, ink);
            if (slanted) Try(() => text.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.BoldAndItalic));
            return new LabPart(text);
        }

        private IEnumerable<string> MakeGoalLab(GoalBandView v)
        {
            var g = v.Lab = new GoalLab();
            var root = g.Root = v.Moment = BandBox(_igCard);
            SetScorerDisplay(root, false);
            g.Red = BakeLabPlate(0x8d0b22, 0xd8122f, 0xff3b4f);
            yield return "LabRed";
            g.Gold = BakeLabPlate(0x5f1aa0, 0xc23291, 0xffb52e);
            g.Purple = BakeLabPlate(0x4b1580, 0xa02a9c, 0xff4a86);
            yield return "LabPlates";
            g.Dark = BakeLabPlate(0x1b0830, 0x2b0d46, 0x3a1259, 330, 132, .32f, false, .1f);
            g.Ball = BakeLabBall();
            g.Glint = BakeLabPlate(0xffffff, 0xffffff, 0xffffff, 40, 96, .32f, false, 0f);
            yield return "LabParts";
            LabFont font = null;
            try { font = LabFont.Load(); } catch (Exception) { }   // no sheet → the plain labels below carry the word and the score
            if (font != null)
            {
                float sharp = Mathf.Clamp(PpPanelScale(), .8f, 1.6f);
                var (_, w, h, rgba, map) = font.Word("GOAL!", 1.25f * sharp, 0xffffff);
                g.GoalWord = BakeLabPixels(w, h, rgba); g.GoalMap = map; g.GoalW = w; g.GoalH = h;
                yield return "LabWord";
                var (dw, dh, digits) = font.DigitStrip(sharp);
                g.Digit = BakeLabPixels(dw, dh, digits);
                yield return "LabDigits";
            }

            var stage = g.Stage = LabBox(root);
            for (int i = 0; i < LabBits; i++)
            {
                g.Bits[i] = LabBox(stage.Box);
                g.Bits[i].Box.style.backgroundColor = new StyleColor((i % 4) switch { 0 => Pc(255, 212, 94), 1 => Pc(255, 74, 134), 2 => Color.white, _ => Pc(179, 107, 255) });
            }
            g.Score = LabBox(stage.Box);
            if (g.Dark != null) SetPicture(g.Score.Box, g.Dark); else g.Score.Box.style.backgroundColor = new StyleColor(Pc(27, 8, 48));
            for (int i = 0; i < 2; i++)
            {
                var part = g.Digits[i] = LabBox(stage.Box);
                var clip = g.DigitBox[i] = part.Box;
                if (_clip) clip.style.overflow = _hidden;
                g.DigitArt[i] = BandBox(clip);
                if (g.Digit != null) SetPicture(g.DigitArt[i], g.Digit);
                g.DigitText[i] = BandLabel(clip, Color.white);
            }
            g.HomeCrest = LabBox(stage.Box); g.AwayCrest = LabBox(stage.Box);
            g.Dash = LabBox(stage.Box); g.Dash.Box.style.backgroundColor = new StyleColor(Color.white);
            yield return "LabScore";
            g.Plate = LabBox(stage.Box);
            if (_clip) g.Plate.Box.style.overflow = _hidden;
            g.Shine = LabBox(g.Plate.Box);
            if (g.Glint != null) SetPicture(g.Shine.Box, g.Glint);
            for (int i = 0; i < LabLetters; i++)
            {
                g.Letters[i] = LabBox(stage.Box);
                if (_clip) g.Letters[i].Box.style.overflow = _hidden;
                g.LetterArt[i] = BandBox(g.Letters[i].Box);
            }
            g.WordText = LabLabel(stage.Box, out g.Word, Color.white, true);
            yield return "LabLetters";
            // Scene parts that must never leave the plate live inside it.
            g.Cover = LabBox(g.Plate.Box);
            if (_clip) g.Cover.Box.style.overflow = _hidden;
            g.CoverArt = BandBox(g.Cover.Box);
            g.Cut = LabBox(g.Plate.Box); g.Cut.Box.style.backgroundColor = new StyleColor(Pc(255, 212, 94));
            for (int i = 0; i < 5; i++) g.Bars[i] = LabBox(stage.Box);
            for (int i = 0; i < 3; i++)
            {
                g.Balls[i] = LabBox(stage.Box);
                if (g.Ball != null) SetPicture(g.Balls[i].Box, g.Ball);
                else g.Balls[i].Box.style.backgroundColor = new StyleColor(Color.white);
            }
            for (int i = 0; i < 2; i++)
            {
                g.Rows[i] = LabBox(stage.Box);
                g.RowText[i] = BandLabel(g.Rows[i].Box, Color.white, TextAnchor.MiddleLeft);
            }
            g.BigA = LabLabel(stage.Box, out g.BigAText, Color.white, true);
            g.BigB = LabLabel(stage.Box, out g.BigBText, Pc(255, 212, 94), true);
            g.Sweep = LabBox(stage.Box); g.Sweep.Box.style.backgroundColor = new StyleColor(Color.white);
            yield return "LabScenes";
            for (int i = 0; i < 4; i++)
            {
                g.Mins[i] = LabBox(stage.Box);
                g.Mins[i].Box.style.backgroundColor = new StyleColor(Pc(22, 8, 36));
                var ball = BandBox(g.Mins[i].Box);
                if (g.Ball != null) SetPicture(ball, g.Ball);
                ball.name = "b";
                g.MinText[i] = BandLabel(g.Mins[i].Box, Pc(255, 212, 94));
            }
            g.Tag = LabLabel(stage.Box, out g.TagText, Pc(26, 6, 40));
            g.TagText.style.backgroundColor = new StyleColor(Pc(255, 94, 148));
            g.FoldBar = LabBox(stage.Box);
            if (g.Dark != null) SetPicture(g.FoldBar.Box, g.Dark); else g.FoldBar.Box.style.backgroundColor = new StyleColor(Pc(27, 8, 48));
            g.FoldText = BandLabel(g.FoldBar.Box, Color.white);
            g.Ready = true;
            RestoreOrdinaryBand();
            yield return "LabFold";
        }

        private Texture2D BakeLabPixels(int w, int h, byte[] rgba)
        {
            Texture2D tex = null;
            try
            {
                tex = UploadPicture(null, new ArtworkPixels(w, h, rgba), null, allowNativeFallback: false);
                if (tex == null) return null;
                tex.hideFlags = HideFlags.HideAndDontSave;
                tex.wrapMode = TextureWrapMode.Clamp;
                tex.filterMode = FilterMode.Bilinear;
                return tex;
            }
            catch (Exception) { DropBandTexture(ref tex); return null; }
        }

        // ---- content ---------------------------------------------------------------------------------------------------------

        private static LabKind LabKindOf(FjMoment m)
        {
            string label = m?.Label ?? "";
            if (!m.AssistLead && m.G == 3) return LabKind.Hat;
            if (m.AssistLead ? (m.A ?? 0) >= 3 : m.G >= 4) return LabKind.Many;
            if (label == "극장골") return LabKind.Late;
            if (label == "역전골") return LabKind.Back;
            if (label.EndsWith("경기 연속 골", StringComparison.Ordinal)) return LabKind.Run;
            if (label == "멀티골" || label.Contains("분 만에")) return LabKind.Two;
            if (Regex.IsMatch(label, "1위|선두")) return LabKind.Top;
            return Regex.IsMatch(label, @"\d+(호|골)") ? LabKind.Count : LabKind.Special;
        }

        // The word, its colour and its scene. Called once per goal, or again when a plain GOAL! turns out to be a special one.
        private void StartGoalLab(LabKind kind, string word, string marks, bool plain = false)
        {
            var v = _igBand; var g = v.Lab;
            if (g.Serial != LabGoalKey || kind is LabKind.Cancel)
            {
                g.Serial = LabGoalKey;
                bool cancel = kind == LabKind.Cancel;
                g.Home = _igHs; g.Away = _igAs;
                g.OldHome = Mathf.Max(0, _igHs + (_igHomeScored ? cancel ? 1 : -1 : 0));
                g.OldAway = Mathf.Max(0, _igAs + (_igHomeScored ? 0 : cancel ? 1 : -1));
            }
            g.Kind = kind; g.Marks = marks ?? ""; g.Settled = false;
            g.Text = word;
            var n = Regex.Match(word, @"\d+");
            g.Number = n.Success && n.Value.Length < 4 ? int.Parse(n.Value, CultureInfo.InvariantCulture) : 0;
            if (!plain && StartGoalFx(g)) { g.WordJob = null; LayoutGoalLab(); return; }   // goalfx-v1: a scene bought in the coin shop
            Texture2D plate = kind switch
            {
                LabKind.Goal => g.Red, LabKind.Hat or LabKind.Many => g.Gold,
                LabKind.Against or LabKind.Cancel => LabTeamPlate(g, kind == LabKind.Cancel ? 0x565f73 : LabAgainstInk()),
                _ => g.Purple
            };
            BandSurface(g.Plate.Box, plate, kind == LabKind.Goal ? Pc(216, 18, 47) : Pc(160, 42, 156));
            g.WordFor = null; g.WordMap = null;
            if (word == "GOAL!" && g.GoalWord != null) { g.WordMap = g.GoalMap; g.WordW = g.GoalW; g.WordH = g.GoalH; ShowLabWord(g, g.GoalWord); }
            else
            {
                float sharp = Mathf.Clamp(PpPanelScale(), .8f, 1.6f);
                g.WordJob = Task.Run(() =>
                {
                    // System only: no FM or Unity call on this thread.
                    var font = LabFont.Load();
                    return font?.Has(word) == true ? font.Word(word, (word.Length > 6 ? 1f : 1.25f) * sharp, kind is LabKind.Hat or LabKind.Many ? 0xfff3c4 : 0xffffff) : default;
                });
            }
            for (int i = 0; i < LabLetters; i++) g.Letters[i].Hide();
            g.Word.text = word;
            LayoutGoalLab();
        }

        private Texture2D LabTeamPlate(GoalLab g, int ink)
        {
            if (g.Team != null && g.TeamInk == ink) return g.Team;
            DropBandTexture(ref g.Team);
            g.TeamInk = ink;
            return g.Team = BakeLabPlate(GlassMix(ink, 0x05070d, .5f), ink, GlassMix(ink, 0xffffff, .2f), 300, 68);
        }

        private static void ShowLabWord(GoalLab g, Texture2D art)
        {
            foreach (var box in g.LetterArt) SetPicture(box, art);
        }

        private void PumpLabWord(GoalLab g)
        {
            if (g.WordJob?.IsCompleted != true) return;
            var job = g.WordJob; g.WordJob = null;
            if (!job.IsCompletedSuccessfully || job.Result.Rgba == null || job.Result.Text != g.Text) return;
            var (_, w, h, rgba, map) = job.Result;
            var art = BakeLabPixels(w, h, rgba);
            if (art == null) return;
            ShowLabWord(g, art);
            DropBandTexture(ref g.WordArt);
            g.WordArt = art; g.WordMap = map; g.WordW = w; g.WordH = h;
            LayoutGoalLab();
        }

        // Crests, the small label over the word and the folded line. Safe to call again while the card is up.
        private void BindGoalLab(FjMoment moment = null)
        {
            var v = _igBand; var g = v?.Lab;
            if (g?.Ready != true) return;
            bool cancel = _igMode is IgMode.Var or IgMode.BandPullback;
            GoalCrests(out var home, out var away);
            BindGoalFxCrests();
            BandImage(g.HomeCrest.Box, null, ref g.HomeShown, home);
            BandImage(g.AwayCrest.Box, null, ref g.AwayShown, away);
            g.FoldText.text = g.Text + "  " + _igHs + " - " + _igAs;
            string tag = moment == null && !cancel && !_igTheirs ? _smChoice is { } m && string.IsNullOrEmpty(m.Word) ? m.Label : "" : moment?.Side ?? "";
            g.TagText.text = tag == moment?.Label ? "" : NoEmoji(tag ?? "");
            LayoutGoalLab();
        }

        // ---- layout ----------------------------------------------------------------------------------------------------------

        private void LayoutGoalLab()
        {
            var v = _igBand; var g = v?.Lab;
            if (g?.Root == null) return;
            float w = v.Width, h = v.Height;
            bool fold = g.Folded = v.Folded;
            float u = g.U = fold ? PpPx(1f) : Mathf.Min(w / LabBoxW, h / LabBoxH);
            float visible = fold ? PpPx(50f) : h;
            if (GoalLabOn) { _igCard.style.width = w; _igCard.style.height = visible; }
            BandRect(g.Root, 0, 0, w, visible);
            BandRect(g.Stage.Box, 0, 0, w, visible);
            if (g.Digits[1] == null || g.FoldText == null) return;
            bool against = g.Kind is LabKind.Against or LabKind.Cancel;
            float ph = g.PlateH = against ? 138f : g.Kind is LabKind.Hat or LabKind.Many ? 178f : 168f;
            float sw = g.ScoreW = 484f, ch = ph * 1.1f, ratio = g.WordMap != null ? g.WordW / (float)Math.Max(1, g.WordH) : BandEm(g.Text) * .8f;
            if (g.Text.Length > 1 && g.WordMap != null && g.Text[^2] > 0x1100) ch = ph * .92f;   // Hangul fills the whole glyph box, capitals only two thirds
            float maxWord = LabBoxW - sw - 70f, ww = ratio * ch;
            if (ww > maxWord - 90f) { ch *= (maxWord - 90f) / ww; ww = maxWord - 90f; }
            float pw = g.PlateW = Mathf.Max(ww + 96f, 420f), left = g.PlateX = (LabBoxW - pw - sw + 50f) * .5f, top = LabTop + (178f - ph) * .5f;
            foreach (var part in new[] { g.Plate, g.Score, g.HomeCrest, g.AwayCrest, g.Dash, g.Digits[0], g.Digits[1], g.Tag })
                SetScorerDisplay(part.Box, !fold);
            SetScorerDisplay(g.WordText.Box, !fold);
            BandRect(g.Plate.Box, left * u, top * u, pw * u, ph * u);
            BandRect(g.Shine.Box, 0, 0, ph * .42f * u, ph * u);
            BandRect(g.Word, (left + 46f) * u, top * u, (pw - 80f) * u, ph * u);
            g.Word.style.fontSize = Mathf.Min(ph * .74f, (pw - 100f) / BandEm(g.Text)) * u;
            float lx = left + (pw - ww) * .5f + 4f, ly = top + (ph - ch) * .5f + 3f, k = g.WordMap != null ? ch / g.WordH : 0f;
            for (int i = 0; i < LabLetters; i++)
            {
                bool on = !fold && g.WordMap != null && i < g.WordMap.Length && g.WordMap[i].W > 0;
                SetScorerDisplay(g.Letters[i].Box, on);
                if (!on) continue;
                var cut = g.WordMap[i];
                BandRect(g.Letters[i].Box, (lx + cut.X * k) * u, ly * u, cut.W * k * u, ch * u);
                BandRect(g.LetterArt[i], -cut.X * k * u, 0, g.WordW * k * u, ch * u);
            }
            // Score: home on the left always. The side that scored is bright, the other stays dim.
            float sx = g.ScoreX = left + pw - 50f, st = top - 18f, sh = ph + 36f, dh = g.DigitH = sh * .62f, dw = dh * .89f, mid = sx + 249f;
            BandRect(g.Score.Box, sx * u, st * u, sw * u, sh * u);
            for (int i = 0; i < 2; i++)
            {
                int value = i == 0 ? g.Home : g.Away, old = i == 0 ? g.OldHome : g.OldAway;
                float cx = mid + (i == 0 ? -70f : 70f);
                BandRect(g.DigitBox[i], (cx - dw * .5f) * u, (st + sh * .21f) * u, dw * u, dh * u);
                bool art = g.Digit != null && value is >= 0 and < 10 && old is >= 0 and < 10;
                SetScorerDisplay(g.DigitArt[i], art); SetScorerDisplay(g.DigitText[i], !art);
                BandRect(g.DigitArt[i], 0, 0, dw * u, dh * 10f * u);
                BandRect(g.DigitText[i], 0, 0, dw * u, dh * u);
                g.DigitText[i].text = value >= 0 ? ScoreText(value) : "";
                g.DigitText[i].style.fontSize = dh * (value > 9 ? .62f : .95f) * u;
                var crest = i == 0 ? g.HomeCrest : g.AwayCrest;
                BandRect(crest.Box, (mid + (i == 0 ? -166f : 166f) - 33f) * u, (st + sh * .5f - 33f) * u, 66f * u, 66f * u);   // score-dash-v1: crest 1 - 1 crest
            }
            // score-dash-v1 (jacob 12-22 22:40 KST '1 - 1'): the line stands between the two digit boxes, so a rolling or a two-figure
            // score never touches it.
            float bar = Mathf.Clamp(136f - dw, 14f, 26f);
            BandRect(g.Dash.Box, (mid - bar * .5f) * u, (st + sh * .5f - 5.5f) * u, bar * u, 11f * u);
            Round(g.Dash.Box, 2f * u);
            if (g.Home < 0 || g.Away < 0) SetScorerDisplay(g.Dash.Box, false);
            g.ForgetRoll();
            SetScorerDisplay(g.FoldBar.Box, fold);
            if (fold)
            {
                BandRect(g.FoldBar.Box, (w - 300f * u) * .5f, 0, 300f * u, 50f * u);
                BandRect(g.FoldText, 0, 0, 300f * u, 50f * u);
                g.FoldText.style.fontSize = Mathf.Min(25f, 250f / BandEm(g.FoldText.text)) * u;
            }
            bool tag = !fold && !string.IsNullOrEmpty(g.TagText.text);
            SetScorerDisplay(g.TagText, tag);
            if (tag)
            {
                float tw = BandEm(g.TagText.text) * 25f + 40f;
                BandRect(g.TagText, (left + 62f) * u, (top - 46f) * u, tw * u, 38f * u);
                g.TagText.style.fontSize = 23f * u;
                Round(g.TagText, 6f * u);
            }
            var marks = g.Kind is LabKind.Hat or LabKind.Many && !fold ? g.Marks.Split(' ', StringSplitOptions.RemoveEmptyEntries) : Array.Empty<string>();
            int skip = Math.Max(0, marks.Length - 4);
            for (int i = 0; i < 4; i++)
            {
                bool on = i + skip < marks.Length;
                SetScorerDisplay(g.Mins[i].Box, on);
                if (!on) continue;
                BandRect(g.Mins[i].Box, (left + 66f + i * 146f) * u, (top - 56f) * u, 136f * u, 46f * u);
                Round(g.Mins[i].Box, 8f * u);
                BandRect(g.Mins[i].Box[0], 12f * u, 8f * u, 30f * u, 30f * u);
                BandRect(g.MinText[i], 44f * u, 0, 88f * u, 46f * u);
                g.MinText[i].text = marks[i + skip];
                g.MinText[i].style.fontSize = 26f * u;
            }
            LayLabScene(g, left, top, pw, ph, u);
            g.Settled = false;
            LayoutGoalFx();
        }

        // Everything the opening scene moves is placed once; the animation only shifts, fades and scales it.
        private void LayLabScene(GoalLab g, float left, float top, float pw, float ph, float u)
        {
            var kind = g.Folded ? LabKind.Goal : g.Kind;
            void Show(LabPart part, bool on) { SetScorerDisplay(part.Box, on); if (on) part.Hide(); }
            bool balls = kind is LabKind.Hat or LabKind.Two;
            for (int i = 0; i < 3; i++)
            {
                bool on = balls && (i < 2 || kind == LabKind.Hat);
                Show(g.Balls[i], on);
                float x = kind == LabKind.Hat ? left + pw * (.22f + .28f * i) : left + pw * (.2f + .44f * i);
                if (on) BandRect(g.Balls[i].Box, (x - ph * .32f) * u, (top + ph * .18f) * u, ph * .64f * u, ph * .64f * u);
            }
            for (int i = 0; i < 5; i++)
            {
                bool on = kind == LabKind.Run;
                Show(g.Bars[i], on);
                float bw = (pw - 180f) / 5f, bh = ph * (.24f + .15f * i);
                if (!on) continue;
                BandRect(g.Bars[i].Box, (left + 92f + i * bw) * u, (top + ph - 10f - bh) * u, (bw - 16f) * u, bh * u);
                g.Bars[i].Box.style.backgroundColor = new StyleColor(i == 4 ? Pc(255, 212, 94) : new Color(1f, 1f, 1f, .86f));
                Round(g.Bars[i].Box, 5f * u);
            }
            bool cover = kind is LabKind.Back or LabKind.Late;
            Show(g.Cover, cover);
            if (cover)
            {
                BandRect(g.Cover.Box, 0, 0, pw * u, ph * u);
                BandRect(g.CoverArt, 0, 0, pw * u, ph * u);
                BandSurface(g.CoverArt, kind == LabKind.Back ? LabTeamPlate(g, BandRgb(CastBand(LabRival()))) : LabTeamPlate(g, 0x241036), Pc(36, 16, 54));
            }
            Show(g.Sweep, kind == LabKind.Back);
            BandRect(g.Sweep.Box, left * u, (top - 10f) * u, 16f * u, (ph + 20f) * u);
            Show(g.Cut, kind == LabKind.Late);
            BandRect(g.Cut.Box, 0, (ph - 12f) * u, (pw - ph * LabSlant) * u, 12f * u);
            for (int i = 0; i < 2; i++)
            {
                bool on = kind == LabKind.Top;
                Show(g.Rows[i], on);
                if (!on) continue;
                BandRect(g.Rows[i].Box, (left + 70f) * u, (top + 8f) * u, (pw - 140f) * u, (ph * .5f - 12f) * u);
                g.Rows[i].Box.style.backgroundColor = new StyleColor(i == 0 ? Pc(27, 8, 48) : Pc(255, 212, 94));
                Round(g.Rows[i].Box, 6f * u);
                BandRect(g.RowText[i], 22f * u, 0, (pw - 180f) * u, (ph * .5f - 12f) * u);
                g.RowText[i].style.fontSize = ph * .27f * u;
                g.RowText[i].style.color = new StyleColor(i == 0 ? Pc(217, 194, 236) : Pc(26, 6, 40));
                g.RowText[i].text = i == 0 ? "1  지금까지 1위" : "2  " + LastPersonToken(_igRawName ?? "");
            }
            bool big = kind is LabKind.Many or LabKind.Two or LabKind.Late or LabKind.Count && (kind != LabKind.Count || g.Number > 0);
            Show(g.BigA, big); Show(g.BigB, big && kind is LabKind.Many or LabKind.Two);
            if (big)
            {
                var marks = g.Marks.Split(' ', StringSplitOptions.RemoveEmptyEntries);
                int n = g.Kind == LabKind.Many ? Math.Max(4, _smChoice?.AssistLead == true ? _smChoice.A ?? 0 : _smChoice?.G ?? g.Number) : g.Number;
                g.BigAText.text = kind == LabKind.Many ? ScoreText(n - 1) : kind == LabKind.Two ? marks.Length > 1 ? marks[^2] : "1" : kind == LabKind.Late ? "85′" : "0";
                g.BigBText.text = kind == LabKind.Many ? ScoreText(n) : marks.Length > 1 ? marks[^1] : "2";
                float bw = kind == LabKind.Two ? pw * .26f : pw;
                BandRect(g.BigAText, (left + (kind == LabKind.Two ? pw * .28f : 0f)) * u, top * u, bw * u, ph * u);
                BandRect(g.BigBText, (left + (kind == LabKind.Two ? pw * .72f : 0f)) * u, top * u, bw * u, ph * u);
                g.BigAText.style.fontSize = g.BigBText.style.fontSize = ph * (kind == LabKind.Two ? .5f : .86f) * u;
                g.BigAText.style.color = new StyleColor(Color.white);
                g.Letter = -1;
            }
            bool bits = kind is not (LabKind.Goal or LabKind.Against or LabKind.Cancel);
            for (int i = 0; i < LabBits; i++)
            {
                Show(g.Bits[i], bits);
                if (bits) BandRect(g.Bits[i].Box, (left + pw * LabRnd(i)) * u, (top + (LabRnd(i + 50) > .45f ? 0f : ph)) * u, (9f + LabRnd(i + 3) * 15f) * u, (8f + LabRnd(i + 4) * 6f) * u);
            }
        }

        // Conceding must never look like our own red GOAL! plate, so a red rival gets a quiet slate instead.
        private int LabAgainstInk()
        {
            int ink = BandRgb(CastBand(_igTheirColor));
            return LiveMatch.NearColour("#" + ink.ToString("x6", CultureInfo.InvariantCulture), "#d8122f") || LiveMatch.NearColour("#" + ink.ToString("x6", CultureInfo.InvariantCulture), "#8d0b22") ? 0x46506a : ink;
        }

        private Color LabRival()
        {
            var d = LiveMatch.MatchNow;
            return BoardColor(d == null ? null : d.mineHome ? d.acol : d.hcol, Pc(12, 79, 184));
        }

        private static float LabRnd(int i) { float x = Mathf.Sin(i * 127.1f) * 43758.5f; return x - Mathf.Floor(x); }

        // ---- motion ----------------------------------------------------------------------------------------------------------

        private static float LabSeg(float t, float at, float length) => Mathf.Clamp01((t - at) / length);
        private static float LabOut(float p) => 1f - (1f - p) * (1f - p) * (1f - p);
        private static float LabBack(float p) { p -= 1f; return 1f + 2.6f * p * p * p + 1.6f * p * p; }

        private void AnimateGoalLab(float age, float total)
        {
            if (GoalFxActive) { AnimateGoalFx(age, total); return; }
            var g = _igBand.Lab;
            PumpLabWord(g);
            bool leaving = age > total - .2f;
            if (_igMode == IgMode.BandPullback) { g.Stage.Pose(0, 0, 1f - Mathf.Clamp01(age / (float)IgBandPullback)); return; }
            float pre = g.Folded ? 0f : LabPre(g.Kind), t = age - pre, u = g.U;
            bool settled = t > 1.6f && g.WordJob == null;
            if (g.Settled && settled && !leaving) return;   // nothing left to move: no writes until the end
            g.Settled = settled;
            float shake = pre > 0f && age < .26f ? Mathf.Sin(age / .26f * 18f) * (1f - age / .26f) * (g.Kind is LabKind.Hat or LabKind.Many ? 13f : 8f) * u : 0f;
            g.Stage.Pose(shake * .6f, shake, leaving ? Mathf.Clamp01((total - age) / .2f) : 1f);
            if (g.Folded) { g.FoldBar.Pose(0, 0, LabOut(LabSeg(age, 0f, .2f))); return; }

            float come = LabOut(LabSeg(age, 0f, .16f)), side = LabOut(LabSeg(age, .08f, .2f));
            g.Plate.Pose(-(1f - come) * 420f * u, 0, come);
            g.Score.Pose(-(1f - side) * 300f * u, 0, side);
            float show = LabOut(LabSeg(age, .18f, .2f)), roll = LabOut(LabSeg(t, .4f, .65f));
            g.Dash.Pose(0, 0, show * .85f);
            bool dimHome = !_igHomeScored;
            for (int i = 0; i < 2; i++)
            {
                (i == 0 ? g.HomeCrest : g.AwayCrest).Pose(0, 0, show);
                g.Digits[i].Pose(0, 0, show * ((i == 0) == dimHome ? .8f : 1f));
                float value = i == 0 ? g.OldHome + (g.Home - g.OldHome) * roll : g.OldAway + (g.Away - g.OldAway) * roll;
                g.RollDigit(i, -value * g.DigitH * u);
            }
            bool calm = g.Kind is LabKind.Against or LabKind.Cancel;
            int count = g.WordMap?.Length ?? 0;
            for (int i = 0; i < count && i < LabLetters; i++)
            {
                if (g.WordMap[i].W == 0) continue;
                float p = calm ? LabOut(LabSeg(t, .08f + i * .06f, .3f)) : LabBack(LabSeg(t, .06f + i * .3f / count, .24f));
                g.Letters[i].Pose(0, -(1f - p) * (calm ? 26f : 130f) * u, p * 1.6f);
            }
            float word = g.WordMap == null && t > 0f && g.WordJob == null ? LabOut(LabSeg(t, .06f, .2f)) : 0f;
            g.WordText.Pose(0, 0, word);
            float shine = calm || g.Kind == LabKind.Goal ? 0f : LabSeg(t, .45f, .6f);
            g.Shine.Pose((shine * (g.PlateW + 60f) - 90f) * u, 0, shine is > 0f and < 1f ? .28f : 0f);
            float tag = LabOut(LabSeg(t, .5f, .22f));
            g.Tag.Pose(0, (1f - tag) * 14f * u, tag);
            for (int i = 0; i < 4; i++)
            {
                float p = LabSeg(t, .55f + i * .16f, .22f);
                g.Mins[i].Pose(0, 0, p * 2f, .4f + .6f * LabBack(p));
            }
            if (pre <= 0f && g.Kind != LabKind.Special) return;
            PlayLabScene(g, age, pre, u);
        }

        // The short scene before the word: each special goal has its own.
        private void PlayLabScene(GoalLab g, float t, float pre, float u)
        {
            bool three = g.Kind is LabKind.Hat or LabKind.Many;
            float burst = LabSeg(t, .02f, three ? 1.5f : .9f), fly = LabOut(burst);
            for (int i = 0; i < LabBits; i++)
            {
                float up = LabRnd(i + 50) > .45f ? -1f : 1f;
                g.Bits[i].Pose((LabRnd(i + 20) - .5f) * 120f * fly * u, (up * fly * (50f + LabRnd(i + 9) * 90f) + (three ? burst * burst * 90f : 0f)) * u,
                    burst is > 0f and < 1f ? Mathf.Min(1f, (1f - burst) * 2f) : 0f, 1f, LabRnd(i + 7) * 360f + burst * 480f);
            }
            float end = 1f - LabSeg(t, pre - .02f, .14f), h = g.PlateH * u, w = g.PlateW * u;
            switch (g.Kind)
            {
                case LabKind.Hat:
                    for (int i = 0; i < 3; i++)
                    {
                        float p = LabSeg(t, .12f + i * .24f, .2f), b = LabBack(p);
                        g.Balls[i].Pose(0, -(1f - b) * 200f * u, p * 2f * end, 1f, (1f - b) * 300f);
                    }
                    break;
                case LabKind.Two:
                    for (int i = 0; i < 2; i++)
                    {
                        float p = LabOut(LabSeg(t, .06f + i * .28f, .2f));
                        g.Balls[i].Pose(-(1f - p) * 420f * u, 0, p * end, 1f, p * 400f);
                        (i == 0 ? g.BigA : g.BigB).Pose(0, 0, p * end, .6f + .4f * p);
                    }
                    break;
                case LabKind.Many:
                {
                    float p = LabBack(LabSeg(t, .34f, .26f));
                    g.BigA.Pose(0, p * h, (1f - LabSeg(t, .34f, .2f)) * LabSeg(t, .08f, .1f) * end);
                    g.BigB.Pose(0, -(1f - p) * h, LabSeg(t, .34f, .14f) * end);
                    break;
                }
                case LabKind.Run:
                    for (int i = 0; i < 5; i++)
                    {
                        float p = LabOut(LabSeg(t, .08f + i * .12f, .16f));
                        g.Bars[i].Pose(0, (1f - p) * h * .4f, p * end);
                    }
                    break;
                case LabKind.Late:
                {
                    float p = LabSeg(t, .08f, .62f);
                    int from = 85, to = 90, extra = 0, tick;
                    string[] at = (_igMinText ?? "").TrimEnd('′', '\'').Split('+');
                    if (at.Length > 1 && int.TryParse(at[1], out int add)) extra = Mathf.Clamp(add, 0, 15);
                    else if (int.TryParse(at[0], out int m) && m is >= 80 and <= 120) { to = m; from = Math.Max(0, m - 5); }
                    tick = Mathf.RoundToInt(p * (to - from + extra));
                    if (g.Letter != tick)
                    {
                        g.Letter = tick;
                        int now = from + tick;
                        g.BigAText.text = now > to ? to + "+" + (now - to) + "′" : now + "′";
                        if (p >= 1f) g.BigAText.style.color = new StyleColor(Pc(255, 212, 94));
                    }
                    g.Cover.Pose(0, 0, end);
                    g.BigA.Pose(0, 0, LabSeg(t, .04f, .08f) * end, 1f + .05f * Mathf.Sin(p * 44f));
                    g.Cut.Pose(-w * p, 0, end * (p < 1f ? 1f : 0f));
                    break;
                }
                case LabKind.Back:
                {
                    // The rival's colour is pushed off the plate by ours.
                    float p = LabOut(LabSeg(t, .3f, .34f));
                    g.Cover.Pose(p * w, 0, p < 1f ? LabSeg(t, .1f, .08f) : 0f);
                    BandRect(g.CoverArt, -p * w, 0, w, h);   // the art stands still while its window slides off
                    g.Sweep.Pose(p * (w - 16f * u), 0, p is > 0f and < 1f ? .95f : 0f);
                    break;
                }
                case LabKind.Top:
                {
                    float p = LabOut(LabSeg(t, .3f, .3f)), row = h * .5f;
                    g.Rows[0].Pose(0, p * row, end * LabSeg(t, .1f, .1f));
                    g.Rows[1].Pose(0, (1f - p) * row, end * LabSeg(t, .1f, .1f));
                    int tick = p > .5f ? 1 : 0;
                    if (g.Letter != tick)
                    {
                        g.Letter = tick;
                        g.RowText[0].text = (tick == 1 ? "2" : "1") + "  지금까지 1위";
                        g.RowText[1].text = (tick == 1 ? "1  " : "2  ") + LastPersonToken(_igRawName ?? "");
                    }
                    break;
                }
                case LabKind.Count:
                {
                    if (g.Number <= 0) break;
                    float p = LabOut(LabSeg(t, .08f, .6f));
                    int tick = Mathf.RoundToInt(p * g.Number);
                    if (g.Letter != tick)
                    {
                        g.Letter = tick; g.BigAText.text = tick.ToString(CultureInfo.InvariantCulture);
                        if (tick == g.Number) g.BigAText.style.color = new StyleColor(Pc(255, 212, 94));
                    }
                    g.BigA.Pose(0, 0, LabSeg(t, .04f, .08f) * end, 1f + .12f * Mathf.Sin(LabSeg(t, .62f, .16f) * Mathf.PI));
                    break;
                }
            }
        }
    }
}
