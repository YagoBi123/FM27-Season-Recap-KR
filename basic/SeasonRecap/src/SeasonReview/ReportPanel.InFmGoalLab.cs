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
    // goal-lab-v1, redrawn as goal-base-v1 (jacob 12-23 17:50 KST "기본 goal도 좀더 업글해바", 17:56 KST picked "C. 가운데가 GOAL"): the free centre goal.
    // goal-one-v1 (jacob 12-24 19:32 KST "A1. 한 장으로"): one flat sheet. The word on a leaning field in the exact middle, each team's crest and
    // score beside it, the scorer and the assister in a row on the same sheet (ReportPanel.InFmGoalPair). Special goals play their own short scene on the plate first. The four broadcast looks are
    // colours of this one shape. It is a second face of the GOAL band: the header, the saved place, the lifetime, the VAR and the
    // spoiler rules all stay in ReportPanel.InFmGoal.
    internal sealed partial class ReportPanel
    {
        private const float LabBoxW = 1240f, LabBoxH = 300f, LabSize = .86f * GoalFit;
        private const float LabTop = 112f, LabHigh = 134f, LabLean = 46f, LabWide = 580f;              // the field with the word, a parallelogram
        private const float SheetWide = 1188f, SheetLeft = (LabBoxW - SheetWide) * .5f, SheetSide = 304f, SheetRound = 16f, LabLeave = .45f;
        private const int LabLetters = 16, LabBits = 14;

        private enum LabKind : byte { Goal, Against, Cancel, Hat, Many, Run, Two, Late, Back, Top, Count, Special, Check, Stands }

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
                        _style.translate = new StyleTranslate(new Translate(new Length(x * _fit + _dx), new Length(y * _fit + _dy), 0f));
                    }
                    if (_s != scale || _sy != tall) { _s = scale; _sy = tall; _style.scale = new StyleScale(new Scale(new Vector3(scale * _fit, tall * _fit, 1f))); }
                    if (_r != turn) { _r = turn; _style.rotate = new StyleRotate(new Rotate(new Angle(turn, AngleUnit.Degree))); }
                }
                catch (Exception) { Still = true; }
            }
            internal void Hide() => Pose(0f, 0f, 0f);

            // crisp-v1: a piece that is laid out at its real size inside a card that is zoomed by 1/fit; dx/dy move it onto whole pixels.
            private float _fit = 1f, _dx, _dy; private bool _cornered;
            internal void Fit(float fit) { if (_fit != fit) Fit(fit, 0f, 0f); }   // the same zoom keeps its place on the pixels
            private void Fit(float fit, float dx, float dy)
            {
                if (Still || _fit == fit && _dx == dx && _dy == dy) return;
                _fit = fit; _dx = dx; _dy = dy;
                try
                {
                    if (!_cornered) { _cornered = true; _style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(new Length(0f), new Length(0f), 0f)); }
                    float x = float.IsNaN(_x) ? 0f : _x, y = float.IsNaN(_x) ? 0f : _y, s = float.IsNaN(_s) ? 1f : _s, tall = float.IsNaN(_s) ? 1f : _sy;
                    _style.translate = new StyleTranslate(new Translate(new Length(x * fit + dx), new Length(y * fit + dy), 0f));
                    _style.scale = new StyleScale(new Scale(new Vector3(s * fit, tall * fit, 1f)));
                }
                catch (Exception) { Still = true; }
            }

            /// <summary>Moves a piece that stands still onto whole pixels of the screen; zoom = of the card around it.</summary>
            internal void Sit(float zoom)
            {
                if (Still) return;
                var r = Box.worldBound; float px = PpPanelScale(); if (!(r.width > 1f) || !float.IsFinite(r.xMin) || !float.IsFinite(r.yMin)) return;
                float x = r.xMin * px, y = r.yMin * px, dx = Mathf.Round(x) - x, dy = Mathf.Round(y) - y;
                if (Mathf.Abs(dx) > .03f || Mathf.Abs(dy) > .03f) Fit(1f / zoom, _dx + dx / (px * zoom), _dy + dy / (px * zoom));
            }
        }

        private sealed class GoalLab
        {
            internal VisualElement Root;
            internal VisualElement CoverArt;
            internal LabPart Stage, Plate, Wait, Cover, HomeCrest, AwayCrest, FoldBar, Tag, WordText, BigA, BigB, Sweep, Cut;
            internal LabPart[] Wings = new LabPart[2], Grounds = new LabPart[2], Mark = new LabPart[2];   // half a sheet each, its ground, the bar under the side that scored
            internal LabPart[] Letters = new LabPart[LabLetters], Balls = new LabPart[3], Bars = new LabPart[5], Rows = new LabPart[2],
                Mins = new LabPart[4], Bits = new LabPart[LabBits], Digits = new LabPart[2];
            internal VisualElement[] LetterArt = new VisualElement[LabLetters], DigitBox = new VisualElement[2], DigitArt = new VisualElement[2];
            internal Label[] DigitText = new Label[2], RowText = new Label[2], MinText = new Label[4];
            internal Label TagText, Word, FoldText, BigAText, BigBText;
            internal Texture2D Red, Gold, Ball, Digit, GoalWord, WordArt, Team;
            internal LabLook Look; internal string LookKey;
            internal Texture2D HomeShown, AwayShown;
            internal int TeamInk = -1;
            internal bool Ready;

            internal LabKind Kind;
            internal string Text = "", Marks = "", WordFor;
            internal Task<(string Text, int W, int H, byte[] Rgba, LabGlyph[] Map)> WordJob;
            internal LabGlyph[] GoalMap, WordMap;
            internal int WordW, WordH, GoalW, GoalH, Number, Letter;
            internal float U = 1f, PlateX, PlateW, PlateH, DigitH;
            internal int OldHome = -1, OldAway = -1, Home = -1, Away = -1;
            internal float More, LongAt = -1f; internal double Chance; internal bool Long;   // long-goal-v1: units the sheet is wider, when it starts to stretch, how likely the shot was
            internal bool Settled, Folded, Keep; internal int Seen;   // Keep: the plate is already up, only its word and colours change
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
                DropBandTexture(ref Red); DropBandTexture(ref Gold);
                DropBandTexture(ref Ball); DropBandTexture(ref Digit);
                DropBandTexture(ref GoalWord); DropBandTexture(ref WordArt); DropBandTexture(ref Team);
                WordJob = null; Ready = false;
            }
        }

        private struct LabGlyph { internal int X, W; }

        private bool GoalLabStock => GoalPlateLook && _igBand?.Styled != true;
        private bool GoalLabOn => _igBand?.Lab?.Ready == true && (_igMode is IgMode.Moment or IgMode.Check || FoeNow || GoalLabStock);
        private long LabGoalKey => GoalEffectSerial * 10000L + _igHs * 100 + _igAs;   // one goal: fixture, rollback generation and score
        private const float GoalFit = InFmSizeState.GoalFit;   // goal-fit-v1 (jacob 12-23 17:34 KST "goal 전체적인 사이즈도 한 10퍼", 19:21 "Goal 15퍼정도 더", and 19:22 the same for the two cells; 23:23 "goal 전체사이즈 10퍼 키우자"): plate and names together
        private float GoalBaseW() => GoalPlateLook ? PpPx(LabBoxW * LabSize) : PpPx(IgBandBoxW * GoalFit);
        private float GoalBaseH() => GoalPlateLook ? PpPx(LabBoxH * LabSize) : PpPx(IgBandBoxH * GoalFit);

        // ---- art (build queue only, except a rival colour and a special word) -----------------------------------------------

        private readonly struct LabTone
        {
            internal readonly int Deep, Main, Word, Line; internal readonly bool Calm;
            internal LabTone(int deep, int main, int word, int line, bool calm = false) { Deep = deep; Main = main; Word = word; Line = line; Calm = calm; }
        }

        // One broadcast look: the sheet (Deep), the row of names on it (Main), the field of an ordinary goal, the bars and the inks.
        private sealed class LabLook
        {
            internal int Deep, Main, Text, Accent, Dim, Bar, Theirs = 0x8b909c; internal LabTone Goal;
        }

        // 클럽 임팩트 always wears the club; the stock purple does with the setting on (club-col-v1). GoalFxClub is dark enough for white words.
        private LabLook LabLookOf(string id, int club, BoardArt.Tone tone) => id switch
        {
            "a" => new() { Deep = 0x0a1628, Main = 0x14294a, Text = 0xffffff, Accent = 0xffd05c, Dim = 0xc3cfe0, Bar = 0xffd05c, Goal = new(GlassMix(club, 0x03060f, .3f), club, 0xffffff, 0xffd05c) },
            "e" => new() { Deep = 0xf7e6cb, Main = 0xecd3ab, Text = 0x1c1a17, Accent = 0xa12a1c, Dim = 0x5e4a36, Bar = 0xa12a1c, Theirs = 0x7d6c58, Goal = new(0x741a10, 0xa12a1c, 0xfff6e6, 0x1c1a17) },
            "c" => new() { Deep = 0x0c0b1f, Main = 0x221c48, Text = 0xffffff, Accent = 0xd2ff5e, Dim = 0xc6c0e6, Bar = 0xd2ff5e, Goal = new(0x9fd32a, 0xc6f53c, 0x12102a, 0xd2ff5e) },
            "isle" => new() { Deep = 0x37003c, Main = 0x37003c, Text = 0xffffff, Accent = 0x00ff85, Dim = 0xdcc8df, Bar = 0x00ff85, Theirs = 0xa883ae, Goal = new(0x00ff85, 0x00ff85, 0x37003c, 0x00ff85) },   // comp-lux-v1
            "nova" => new() { Deep = 0x070c33, Main = 0x0b1354, Text = 0xffffff, Accent = 0x9fd8ff, Dim = 0xc3ccf5, Bar = 0xffffff, Theirs = 0x7380c9, Goal = new(0xffffff, 0xffffff, 0x070c33, 0x9fd8ff) },
            _ when CompArt.Of(id) is { } k => new() { Deep = k.Bg2, Main = k.Bg, Text = k.Ink, Accent = k.Hot, Dim = k.Soft, Bar = k.Fill, Theirs = k.Theirs, Goal = new(GlassMix(k.Fill, 0x000000, k.FillInk == 0xffffff ? .2f : 0f), k.Fill, k.FillInk, k.Rule[0]) },   // comp-sets-v1: the colours of the match day
            _ when tone != null => LabClubLook(tone),
            _ => new() { Deep = 0x1a0a2a, Main = 0x2d1342, Text = 0xffffff, Accent = 0xff7aa6, Dim = 0xcbb9dc, Bar = 0xff4a86, Theirs = 0x8b5cc4, Goal = new(0x8a24a0, 0xff4a86, 0xffffff, 0xff7aa6) }
        };

        private LabLook LabClubLook(BoardArt.Tone t)
        {
            bool white = BoardArt.Contrast(0xffffff, t.Side2) >= 3.6;   // a yellow or white club: dark letters
            return new() { Deep = t.Bg, Main = t.Bg2, Text = 0xffffff, Accent = t.Lit, Dim = t.Soft, Bar = t.Lit, Theirs = t.Theirs,
                Goal = new(white ? GlassMix(t.Side2, 0x000000, .22f) : GlassMix(t.Side2, 0xffffff, .1f), t.Side2, white ? 0xffffff : 0x14161c, t.Lit) };
        }

        // The one place that gives a kind its colours, the VAR steps included (goal-var-v1).
        private static LabTone LabToneOf(LabLook look, LabKind kind) => kind switch
        {
            LabKind.Goal => look.Goal,
            LabKind.Against => new(0x3a3548, 0x625c74, 0xffffff, 0x8d99b0, true),   // conceding never looks like our own goal
            LabKind.Cancel => new(0x33323c, 0x545160, 0xffffff, 0x8d99b0, true),
            LabKind.Check => new(0x173a78, 0x1f56a8, 0xffffff, 0x8fc0ff, true),
            LabKind.Stands => new(0x0a5a38, 0x12925a, 0xffffff, 0x7fe3b0),
            _ => new(0xc98a12, 0xffc93c, 0x2a1500, 0xffc93c)
        };

        private static Color LabInk(int rgb, float a = 1f) => new() { r = ((rgb >> 16) & 255) / 255f, g = ((rgb >> 8) & 255) / 255f, b = (rgb & 255) / 255f, a = a };
        private static int LabOn(int ground) => RelLum(LabInk(ground)) > .3f ? 0x1a0c05 : 0xffffff;   // words on a small filled label

        // The field with the word: one flat leaning shape, its colour runs from Deep on the left to Main on the right.
        private Texture2D BakeLabPlate(int deep, int main)
        {
            float sharp = Mathf.Clamp(PpPanelScale(), .8f, 1.6f) * LabSize;
            int w = (int)(LabWide * sharp), h = (int)(LabHigh * sharp);
            var art = new BandBitmap(w, h);
            float lean = LabLean * sharp;
            for (int y = 0; y < h; y++)
            {
                float side = lean * (1f - (y + .5f) / h), end = w - lean + side;
                for (int x = Math.Max(0, (int)side - 1); x < Math.Min(w, (int)end + 2); x++)
                {
                    float cover = Mathf.Clamp01(Math.Min(x + 1 - side, end - x));
                    if (cover > 0f) art.Run(y, x, x + 1, GlassMix(deep, main, Mathf.Clamp01((x + y * .47f) / (w + h * .47f))), (byte)(cover * 255f + .5f));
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

        // Pretendard Black, 4 bit coverage at 120 px, stored slanted (.17 round row 101) and drawn upright. Only System code: this also runs on a worker for a special word.
        private sealed class LabFont
        {
            internal const int H = 120, Top = 6, Low = 114;
            private const float Lean = .17f, Foot = 101f;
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

            // Where the upright letter really begins and ends.
            private (float Lo, float Hi) Span(char c)
            {
                var g = _map[c];
                float lo = g.W, hi = 0f;
                for (int y = Top; y < Low; y++)
                    for (int x = 0; x < g.W; x++)
                    {
                        if (At(g.At, g.W, x, y) < .3f) continue;
                        float up = x - Lean * (Foot - y);
                        lo = Math.Min(lo, up); hi = Math.Max(hi, up + 1f);
                    }
                return (lo, hi);
            }

            private void Draw(byte[] rgba, int width, int height, char c, float left, float top, float scale, int rgb)
            {
                var g = _map[c];
                int x0 = Math.Max(0, (int)(left - 16f * scale)), x1 = Math.Min(width, (int)(left + g.W * scale) + 2);
                int y0 = Math.Max(0, (int)top), y1 = Math.Min(height, (int)(top + (Low - Top) * scale) + 2);
                for (int y = y0; y < y1; y++)
                    for (int x = x0; x < x1; x++)
                    {
                        float row = (y + .5f - top) / scale - .5f + Top, a = Sample(g.At, g.W, (x + .5f - left) / scale - .5f + Lean * (Foot - row), row);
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

            private static int Tight(char c) => c > 0x1100 ? 0 : 5;   // Hangul strokes would touch
            internal float Units(string text)
            {
                float n = 0;
                foreach (char c in text) n += c == ' ' ? 34 : _map.TryGetValue(c, out var g) ? g.Adv - Tight(c) : 0;
                return n;
            }

            internal bool Has(string text)
            {
                foreach (char c in text) if (c != ' ' && !_map.ContainsKey(c)) return false;
                return text.Length is > 0 and <= LabLetters;
            }

            // The map gives each letter's slice, so every letter can rise alone.
            internal (string, int, int, byte[], LabGlyph[]) Word(string text, float scale, int ink)
            {
                int w = (int)((Units(text) + 24) * scale), h = (int)((Low - Top) * scale);
                var rgba = new byte[w * h * 4];
                var map = new LabGlyph[text.Length];
                float x = 12f;
                for (int i = 0; i < text.Length; i++)
                {
                    char c = text[i];
                    if (c == ' ') { map[i] = new LabGlyph { X = (int)(x * scale), W = 0 }; x += 34; continue; }
                    var g = _map[c]; var (lo, hi) = Span(c);
                    float left = x + g.Off - 5;
                    int from = Math.Max(0, (int)((left + lo) * scale) - 1);
                    map[i] = new LabGlyph { X = from, W = Math.Min(w, (int)((left + hi) * scale) + 2) - from };
                    Draw(rgba, w, h, c, left * scale, 0f, scale, ink);
                    x += g.Adv - Tight(c);
                }
                return (text, w, h, rgba, map);
            }

            // 0..9 below each other, for the rolling score.
            internal (int W, int H, byte[] Rgba) DigitStrip(float scale, int ink)
            {
                int w = (int)(96 * scale), cell = (int)((Low - Top) * scale), h = cell * 10;
                var rgba = new byte[w * h * 4];
                for (int d = 0; d < 10; d++)
                {
                    var (lo, hi) = Span((char)('0' + d));
                    Draw(rgba, w, h, (char)('0' + d), (w - (lo + hi) * scale) / 2f, d * cell, scale, ink);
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

        // The free plate wears the broadcast look; over another set's band (special goals and VAR only) it wears 방송 유리판.
        private string LabLookId => PieceStock("goal") && _familyId is "a" or "c" or "e" ? _familyId : PieceId("goal") is "isle" or "nova" ? PieceId("goal") : CompArt.Of(PieceId("goal")) is { } worn ? worn.Id : "h";
        private string LabLookKey() { string id = LabLookId; return id == "a" ? id + GoalFxClub().ToString("x6", CultureInfo.InvariantCulture) : id == "h" ? id + ClubTone()?.Id : id; }

        // Everything that carries the look's colours, in small steps. Between goals, or at once when a goal finds the wrong look.
        private IEnumerable<string> PaintLabLook(GoalLab g)
        {
            g.LookKey = LabLookKey();
            var look = g.Look = LabLookOf(LabLookId, GoalFxClub(), ClubTone());
            float sharp = Mathf.Clamp(PpPanelScale(), .8f, 1.6f);
            DropBandTexture(ref g.Red);
            g.Red = BakeLabPlate(look.Goal.Deep, look.Goal.Main);
            yield return "LabPlate";
            for (int i = 0; i < 2; i++)
            {
                if (g.Grounds[i] != null) g.Grounds[i].Box.style.backgroundColor = new StyleColor(LabInk(look.Deep));
                if (g.DigitText[i] != null) g.DigitText[i].style.color = new StyleColor(LabInk(look.Text));
            }
            yield return "LabWings";
            LabFont font = null;
            try { font = LabFont.Load(); } catch (Exception) { }   // no sheet → the plain labels carry the word and the score
            DropBandTexture(ref g.GoalWord); DropBandTexture(ref g.Digit); g.GoalMap = null;
            if (font != null)
            {
                var (_, w, h, rgba, map) = font.Word("GOAL", 1.1f * sharp, look.Goal.Word);
                g.GoalWord = BakeLabPixels(w, h, rgba); g.GoalMap = map; g.GoalW = w; g.GoalH = h;
                yield return "LabWord";
                var (dw, dh, digits) = font.DigitStrip(.85f * sharp, look.Text);
                g.Digit = BakeLabPixels(dw, dh, digits);
            }
            for (int i = 0; i < 2; i++) if (g.DigitArt[i] != null && g.Digit != null) SetPicture(g.DigitArt[i], g.Digit);
            if (g.FoldText != null)
            {
                g.FoldBar.Box.style.backgroundColor = new StyleColor(LabInk(look.Main)); g.FoldText.style.color = new StyleColor(LabInk(look.Text));
                for (int i = 0; i < 4; i++) { g.Mins[i].Box.style.backgroundColor = new StyleColor(LabInk(look.Deep)); g.MinText[i].style.color = new StyleColor(LabInk(look.Text)); }
            }
            yield return "LabDigits";
        }

        private void KeepLabLook()
        {
            var g = _igBand?.Lab;
            if (g?.Ready != true || g.LookKey == LabLookKey()) return;
            foreach (string _ in PaintLabLook(g)) { }
        }

        private IEnumerable<string> MakeGoalLab(GoalBandView v)
        {
            var g = v.Lab = new GoalLab();
            var root = g.Root = v.Moment = BandBox(_igCard);
            SetScorerDisplay(root, false);
            foreach (string step in PaintLabLook(g)) yield return step;
            var gold = LabToneOf(g.Look, LabKind.Special);
            g.Gold = BakeLabPlate(gold.Deep, gold.Main);
            yield return "LabPlates";
            g.Ball = BakeLabBall();
            yield return "LabParts";

            var stage = g.Stage = LabBox(root);
            for (int i = 0; i < LabBits; i++)
            {
                g.Bits[i] = LabBox(stage.Box);
                g.Bits[i].Box.style.backgroundColor = new StyleColor((i % 3) switch { 0 => Pc(255, 201, 60), 1 => Color.white, _ => Pc(255, 228, 140) });
            }
            // The sheet lies under the field and opens from its middle to both sides.
            for (int i = 0; i < 2; i++)
            {
                var wing = g.Wings[i] = LabBox(stage.Box);
                if (_clip) wing.Box.style.overflow = _hidden;
                g.Grounds[i] = LabBox(wing.Box);
                g.Grounds[i].Box.style.backgroundColor = new StyleColor(LabInk(g.Look.Deep));
                g.Mark[i] = LabBox(wing.Box);
                g.Digits[i] = LabBox(wing.Box);
                var clip = g.DigitBox[i] = g.Digits[i].Box;
                if (_clip) clip.style.overflow = _hidden;
                g.DigitArt[i] = BandBox(clip);
                if (g.Digit != null) SetPicture(g.DigitArt[i], g.Digit);
                g.DigitText[i] = BandLabel(clip, LabInk(g.Look.Text));
            }
            g.HomeCrest = LabBox(g.Wings[0].Box); g.AwayCrest = LabBox(g.Wings[1].Box);
            yield return "LabScore";
            // Words, covers and lights never leave the plate, so they live inside it.
            g.Plate = LabBox(stage.Box);
            if (_clip) g.Plate.Box.style.overflow = _hidden;
            for (int i = 0; i < LabLetters; i++)
            {
                g.Letters[i] = LabBox(g.Plate.Box);
                if (_clip) g.Letters[i].Box.style.overflow = _hidden;
                g.LetterArt[i] = BandBox(g.Letters[i].Box);
            }
            g.WordText = LabLabel(g.Plate.Box, out g.Word, Color.white);
            yield return "LabLetters";
            g.Cover = LabBox(g.Plate.Box);
            if (_clip) g.Cover.Box.style.overflow = _hidden;
            g.CoverArt = BandBox(g.Cover.Box);
            g.Cut = LabBox(g.Plate.Box); g.Cut.Box.style.backgroundColor = new StyleColor(Pc(255, 212, 94));
            g.Wait = LabBox(g.Plate.Box); g.Wait.Box.style.backgroundColor = new StyleColor(Pc(191, 224, 255));
            for (int i = 0; i < 5; i++) g.Bars[i] = LabBox(g.Plate.Box);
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
            g.BigA = LabLabel(g.Plate.Box, out g.BigAText, Color.white, true);
            g.BigB = LabLabel(g.Plate.Box, out g.BigBText, Color.white, true);
            g.Sweep = LabBox(stage.Box); g.Sweep.Box.style.backgroundColor = new StyleColor(Color.white);
            yield return "LabScenes";
            for (int i = 0; i < 4; i++)
            {
                g.Mins[i] = LabBox(stage.Box);
                g.Mins[i].Box.style.backgroundColor = new StyleColor(LabInk(g.Look.Deep));
                g.MinText[i] = BandLabel(g.Mins[i].Box, LabInk(g.Look.Text));
            }
            g.Tag = LabLabel(stage.Box, out g.TagText, Color.white);
            g.FoldBar = LabBox(stage.Box);
            g.FoldBar.Box.style.backgroundColor = new StyleColor(LabInk(g.Look.Main));
            g.FoldText = BandLabel(g.FoldBar.Box, LabInk(g.Look.Text));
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
                g.Home = GoalShownHs; g.Away = GoalShownAs;
                g.OldHome = Mathf.Max(0, g.Home + (_igHomeScored ? cancel ? 1 : -1 : 0));
                g.OldAway = Mathf.Max(0, g.Away + (_igHomeScored ? 0 : cancel ? 1 : -1));
            }
            g.Keep = (kind == LabKind.Cancel || g.Kind == LabKind.Check && kind == LabKind.Stands) && unchecked(Environment.TickCount - g.Seen) < 400;
            if (!g.Keep) KeepLabLook();
            g.Kind = kind; g.Marks = marks ?? ""; g.Settled = false;
            g.Long = false; g.Chance = g.More = 0f; g.LongAt = -1f;
            var n = Regex.Match(word, @"\d+");
            g.Number = n.Success && n.Value.Length < 4 ? int.Parse(n.Value, CultureInfo.InvariantCulture) : 0;
            if (SceneWords.English) word = SceneWords.Big(word);   // scene-lang-v1: everything above was decided on the Korean word
            g.Text = word;
            if (plain) StopFoeLine();
            else if (StartFoeLine(g)) { StartGoalFx(g); g.WordJob = null; SetScorerDisplay(g.Stage.Box, false); LayoutGoalLab(); return; }   // goal-foe-v1
            if (!plain && StartGoalFx(g)) { g.WordJob = null; LayoutGoalLab(); return; }   // goalfx-v1: a scene bought in the coin shop
            g.Text = word = word.TrimEnd('!');
            var tone = kind == LabKind.Against && _foeWord == "club" ? FoeClubTone() : LabToneOf(g.Look, kind);
            SetScorerDisplay(g.Stage.Box, true);
            BandSurface(g.Plate.Box, kind == LabKind.Goal ? g.Red : tone.Main == LabToneOf(g.Look, LabKind.Special).Main ? g.Gold : LabTeamPlate(g, tone), LabInk(tone.Main));
            g.Word.style.color = new StyleColor(LabInk(tone.Word));
            int bar = kind == LabKind.Goal ? g.Look.Bar : kind == LabKind.Against && _foeWord != "club" ? g.Look.Theirs : tone.Line;
            foreach (var mark in g.Mark) mark.Box.style.backgroundColor = new StyleColor(LabInk(bar));
            g.TagText.style.backgroundColor = new StyleColor(LabInk(tone.Line)); g.TagText.style.color = new StyleColor(LabInk(LabOn(tone.Line)));
            g.WordFor = null; g.WordMap = null;
            if (word == "GOAL" && g.GoalWord != null) { g.WordMap = g.GoalMap; g.WordW = g.GoalW; g.WordH = g.GoalH; ShowLabWord(g, g.GoalWord); }
            else
            {
                float sharp = Mathf.Clamp(PpPanelScale(), .8f, 1.6f);
                g.WordJob = Task.Run(() =>
                {
                    // System only: no FM or Unity call on this thread.
                    var font = LabFont.Load();
                    return font?.Has(word) == true ? font.Word(word, (word.Length > 6 ? .9f : 1.1f) * sharp, tone.Word) : default;
                });
            }
            for (int i = 0; i < LabLetters; i++) g.Letters[i].Hide();
            g.Word.text = word;
            LayoutGoalLab();
        }

        // The plate of a rarer kind, or the cover of a special scene: one is held at a time.
        private Texture2D LabTeamPlate(GoalLab g, LabTone tone)
        {
            if (g.Team != null && g.TeamInk == tone.Main) return g.Team;
            DropBandTexture(ref g.Team);
            g.TeamInk = tone.Main;
            return g.Team = BakeLabPlate(tone.Deep, tone.Main);
        }

        private static void ShowLabWord(GoalLab g, Texture2D art)
        {
            foreach (var box in g.LetterArt) SetPicture(box, art);
        }

        // long-goal-v1 (jacob 12-26 "여섯 가지 다"): a goal of a shot that hardly ever goes in gets more O's, and the chance stands over the sheet.
        // The figure often comes a moment after the plate: it stretches then.
        private void PumpLongGoal(GoalLab g, float age, float total)
        {
            if (_gtUp || g.Long || g.Kind != LabKind.Goal || g.Folded || _igTheirs || _igMode != IgMode.Band || g.Text != "GOAL" || g.GoalWord == null || total - age < 1.6f) return;
            if (CastChance(_igHomeScored ? GoalShownHs : GoalShownAs) is not { } chance) return;
            g.Long = true;
            int o = CastMath.LongO(chance);
            if (o < 2) return;
            string word = g.Text = "G" + new string('O', o) + "AL";
            int ink = g.Look.Goal.Word; float sharp = Mathf.Clamp(PpPanelScale(), .8f, 1.6f);
            g.Chance = chance;
            g.WordJob = Task.Run(() => LabFont.Load()?.Word(word, 1.1f * sharp, ink) ?? default);   // System only on this thread
        }

        // As wide as the word needs, never past the edge of the screen.
        private float LongMore(GoalLab g, float word, float room)
        {
            if (g.Chance <= 0d || g.Folded || g.WordMap == null || g.WordW == g.GoalW) return 0f;
            float more = Mathf.Max(0f, word - room);
            var card = _igCard.worldBound;
            if (!(card.width > 1f)) return more;
            float unit = g.U * card.width / _igBand.Width, middle = card.x + card.width * .5f, screen = Screen.width / PpPanelScale();
            return Mathf.Clamp(2f * Mathf.Min(middle, screen - middle) / unit - SheetWide - 24f, 0f, more);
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
            if (g.Chance > 0d) { g.LongAt = Mathf.Max(.42f, (float)(DateTime.UtcNow - _igShownAt).TotalSeconds); BindGoalLab(); if (_pair?.Up == true && _pair.Pill) LayoutGoalPair(_pair); }
            else LayoutGoalLab();
        }

        // Crests, the small label over the word and the folded line. Safe to call again while the card is up.
        private void BindGoalLab(FjMoment moment = null)
        {
            var v = _igBand; var g = v?.Lab;
            if (g?.Ready != true) return;
            bool cancel = _igMode is IgMode.Var or IgMode.BandPullback;
            GoalCrests(out var home, out var away);
            BindGoalFxCrests(); _foeDirty = _foeLine;
            BandImage(g.HomeCrest.Box, null, ref g.HomeShown, home);
            BandImage(g.AwayCrest.Box, null, ref g.AwayShown, away);
            g.FoldText.text = g.Text + "  " + GoalShownHs + " - " + GoalShownAs;
            string tag = _igMode == IgMode.Check ? "" : moment == null && !cancel && !_igTheirs ? _smChoice is { } m && string.IsNullOrEmpty(m.Word) ? m.Label : "" : moment?.Side ?? "";
            g.TagText.text = tag == moment?.Label ? "" : NoEmoji(SceneWords.Say(tag ?? ""));
            if (g.Chance > 0d && g.TagText.text.Length == 0) g.TagText.text = SceneWords.Chance(g.Chance);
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
            // The field never changes its size: a longer word gets smaller letters.
            const float ph = LabHigh, top = LabTop;
            float pw = LabWide, left = SheetLeft + SheetSide, room = pw - 2f * LabLean - 34f;
            float ch = 111f, ratio = g.WordMap != null ? g.WordW / (float)Math.Max(1, g.WordH) : BandEm(g.Text) * .8f, ww;
            if (g.Text.Length > 0 && g.Text[^1] > 0x1100) ch = 100f;   // Hangul fills its whole box
            ww = ratio * ch;
            float more = g.More = LongMore(g, ww, room);
            pw += more; room += more; left -= more * .5f;
            g.PlateH = ph; g.PlateW = pw; g.PlateX = left;
            if (ww > room) { ch *= room / ww; ww = room; }
            foreach (var part in new[] { g.Plate, g.Wings[0], g.Wings[1], g.Tag }) SetScorerDisplay(part.Box, !fold);
            BandRect(g.Plate.Box, left * u, top * u, pw * u, ph * u);
            BandRect(g.Wait.Box, ((pw - LabLean) * .5f - 65f) * u, (ph - 7f) * u, 130f * u, 7f * u);
            BandRect(g.Word, 50f * u, 0, (pw - 100f) * u, ph * u);
            g.Word.style.fontSize = Mathf.Min(ph * .8f, room / BandEm(g.Text)) * u;
            float lx = (pw - ww) * .5f, ly = (ph - ch) * .5f + 2f, k = g.WordMap != null ? ch / g.WordH : 0f;
            for (int i = 0; i < LabLetters; i++)
            {
                bool on = !fold && g.WordMap != null && i < g.WordMap.Length && g.WordMap[i].W > 0;
                SetScorerDisplay(g.Letters[i].Box, on);
                if (!on) continue;
                var cut = g.WordMap[i];
                BandRect(g.Letters[i].Box, (lx + cut.X * k) * u, ly * u, cut.W * k * u, ch * u);
                BandRect(g.LetterArt[i], -cut.X * k * u, 0, g.WordW * k * u, ch * u);
            }
            // Home on the left always: crest, score, word, score, crest. The side that scored is bright and has the bar.
            float half = (SheetWide + more) * .5f;
            float dh = g.DigitH = 89f, dw = 79f, wy = (ph - dh) * .5f + 2f;
            for (int i = 0; i < 2; i++)
            {
                float At(float x, float w) => (i == 0 ? x - w * .5f : half - x - w * .5f) * u;   // x from the outer edge to the piece's middle
                BandRect(g.Wings[i].Box, (SheetLeft - more * .5f + i * half) * u, top * u, half * u, (ph + 1f) * u);
                BandRect(g.Mark[i].Box, i == 0 ? 0f : (half - SheetSide) * u, (ph - 6f) * u, SheetSide * u, 6f * u);
                SetScorerDisplay(g.Mark[i].Box, (i == 0) == _igHomeScored && g.Kind != LabKind.Cancel);
                int value = i == 0 ? g.Home : g.Away, old = i == 0 ? g.OldHome : g.OldAway;
                bool art = g.Digit != null && value is >= 0 and < 10 && old is >= 0 and < 10;
                float wide = art ? dw : 100f;
                BandRect(g.DigitBox[i], At(218f, wide), wy * u, wide * u, dh * u);
                SetScorerDisplay(g.DigitArt[i], art); SetScorerDisplay(g.DigitText[i], !art);
                BandRect(g.DigitArt[i], 0, 0, dw * u, dh * 10f * u);
                BandRect(g.DigitText[i], 0, 0, wide * u, dh * u);
                g.DigitText[i].text = value >= 0 ? ScoreText(value) : "";
                g.DigitText[i].style.fontSize = (value > 9 ? 66f : 90f) * u;
                BandRect((i == 0 ? g.HomeCrest : g.AwayCrest).Box, At(110f, 84f), (ph - 84f) * .5f * u, 84f * u, 84f * u);
            }
            ShapeSheet(g);
            g.ForgetRoll();
            SetScorerDisplay(g.FoldBar.Box, fold);
            if (fold)
            {
                BandRect(g.FoldBar.Box, (w - 300f * u) * .5f, 0, 300f * u, 50f * u);
                Round(g.FoldBar.Box, 10f * u);
                BandRect(g.FoldText, 0, 0, 300f * u, 50f * u);
                g.FoldText.style.fontSize = Mathf.Min(25f, 250f / BandEm(g.FoldText.text)) * u;
            }
            PlaceLabLine(g);
            LayLabScene(g, left, top, pw, ph, u);
            g.Settled = false;
            LayoutGoalFx(); SetScorerDisplay(g.Stage.Box, !GoalFxActive && !FoeLineUp); LayFoeLine();
        }

        // The row of names carries the round corners on its side of the sheet.
        private void ShapeSheet(GoalLab g)
        {
            bool open = _pair?.Up == true && _pair.Pill, over = open && _pair.Over;
            float round = SheetRound * g.U; var none = new StyleLength(0f); StyleLength above = over ? none : new StyleLength(round), below = open && !over ? none : new StyleLength(round);
            for (int i = 0; i < 2; i++)
            {
                if (g.Grounds[i] == null) return;
                float high = LabHigh + (open && !over ? 1f : 0f);   // one unit under the row: no hair of grass between them
                g.Wings[i].Box.style.height = high * g.U;
                BandRect(g.Grounds[i].Box, 0, 0, (SheetWide + g.More) * .5f * g.U, high * g.U);
                var s = g.Wings[i].Box.style;
                s.borderTopLeftRadius = i == 0 ? above : none; s.borderBottomLeftRadius = i == 0 ? below : none;
                s.borderTopRightRadius = i == 1 ? above : none; s.borderBottomRightRadius = i == 1 ? below : none;
            }
        }

        // One centred line above the sheet: what this goal also was, then the minutes of his goals.
        private void PlaceLabLine(GoalLab g)
        {
            float u = g.U, y = (LabTop - 43f - (_pair?.Up == true && _pair.Pill && _pair.Over ? RowHigh : 0f)) * u;
            bool tag = !g.Folded && !string.IsNullOrEmpty(g.TagText.text);
            SetScorerDisplay(g.TagText, tag);
            var marks = LabMarks(g);
            int skip = Math.Max(0, marks.Length - 4);
            float tw = tag ? BandEm(g.TagText.text) * 25f + 30f : 0f, line = tag ? tw + 8f : 0f;
            for (int i = skip; i < marks.Length; i++) line += BandEm(marks[i]) * 24f + 36f;
            float x = (LabBoxW - line + 8f) * .5f;
            if (tag)
            {
                BandRect(g.TagText, x * u, y, tw * u, 35f * u);
                g.TagText.style.fontSize = 23f * u;
                Round(g.TagText, 7f * u);
                x += tw + 8f;
            }
            for (int i = 0; i < 4; i++)
            {
                bool on = i + skip < marks.Length;
                SetScorerDisplay(g.Mins[i].Box, on);
                if (!on) continue;
                float mw = BandEm(marks[i + skip]) * 24f + 28f;
                BandRect(g.Mins[i].Box, x * u, y, mw * u, 35f * u);
                Round(g.Mins[i].Box, 7f * u);
                BandRect(g.MinText[i], 0, 0, mw * u, 35f * u);
                g.MinText[i].text = marks[i + skip];
                g.MinText[i].style.fontSize = 23f * u;
                x += mw + 8f;
            }
        }

        private static string[] LabMarks(GoalLab g) =>
            g.Kind is LabKind.Hat or LabKind.Many or LabKind.Two && !g.Folded ? g.Marks.Split(' ', StringSplitOptions.RemoveEmptyEntries) : Array.Empty<string>();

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
                float x = kind == LabKind.Hat ? left + pw * (.22f + .28f * i) : left + pw * (.21f + .42f * i);
                if (on) BandRect(g.Balls[i].Box, (x - ph * .32f) * u, (top + ph * .18f) * u, ph * .64f * u, ph * .64f * u);
            }
            for (int i = 0; i < 5; i++)
            {
                bool on = kind == LabKind.Run;
                Show(g.Bars[i], on);
                float bw = (pw - 180f) / 5f, bh = ph * (.24f + .15f * i);
                if (!on) continue;
                BandRect(g.Bars[i].Box, (98f + i * bw) * u, (ph - 10f - bh) * u, (bw - 16f) * u, bh * u);
                g.Bars[i].Box.style.backgroundColor = new StyleColor(LabInk(i == 4 ? 0x2a1500 : 0xffffff, i == 4 ? 1f : .8f));
                Round(g.Bars[i].Box, 5f * u);
            }
            bool cover = kind is LabKind.Back or LabKind.Late;
            Show(g.Cover, cover);
            if (cover)
            {
                BandRect(g.Cover.Box, 0, 0, pw * u, ph * u);
                BandRect(g.CoverArt, 0, 0, pw * u, ph * u);
                BandSurface(g.CoverArt, LabTeamPlate(g, kind == LabKind.Back ? LabRivalTone() : new LabTone(0x0e0a1c, 0x2b2347, 0xffffff, 0xffffff, true)), Pc(36, 16, 54));
            }
            Show(g.Sweep, kind == LabKind.Back);
            BandRect(g.Sweep.Box, (left + 48f) * u, (top + 3f) * u, 12f * u, (ph - 6f) * u);
            Show(g.Cut, kind == LabKind.Late);
            BandRect(g.Cut.Box, 14f * u, (ph - 9f) * u, (pw - LabLean - 28f) * u, 9f * u);
            for (int i = 0; i < 2; i++)
            {
                bool on = kind == LabKind.Top;
                Show(g.Rows[i], on);
                if (!on) continue;
                BandRect(g.Rows[i].Box, (left + 58f) * u, (top + 8f) * u, (pw - 116f) * u, (ph * .5f - 12f) * u);
                g.Rows[i].Box.style.backgroundColor = new StyleColor(LabInk(i == 0 ? 0x2a1500 : 0xfff6d8));
                Round(g.Rows[i].Box, 6f * u);
                BandRect(g.RowText[i], 22f * u, 0, (pw - 180f) * u, (ph * .5f - 12f) * u);
                g.RowText[i].style.fontSize = ph * .27f * u;
                g.RowText[i].style.color = new StyleColor(LabInk(i == 0 ? 0xffe9b8 : 0x2a1500));
                g.RowText[i].text = i == 0 ? "1  " + SceneWords.Say("지금까지 1위") : "2  " + LastPersonToken(_igRawName ?? "");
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
                BandRect(g.BigAText, (kind == LabKind.Two ? pw * .28f : 0f) * u, 0, bw * u, ph * u);
                BandRect(g.BigBText, (kind == LabKind.Two ? pw * .7f : 0f) * u, 0, bw * u, ph * u);
                g.BigAText.style.fontSize = g.BigBText.style.fontSize = ph * (kind == LabKind.Two ? .46f : .86f) * u;
                g.BigAText.style.color = g.BigBText.style.color = new StyleColor(LabInk(kind == LabKind.Late ? 0xffffff : 0x2a1500));
                g.Letter = -1;
            }
            bool bits = kind is not (LabKind.Goal or LabKind.Against or LabKind.Cancel or LabKind.Check or LabKind.Stands);
            for (int i = 0; i < LabBits; i++)
            {
                Show(g.Bits[i], bits);
                if (bits) BandRect(g.Bits[i].Box, (left + pw * LabRnd(i)) * u, (top + (LabRnd(i + 50) > .45f ? 0f : ph)) * u, (9f + LabRnd(i + 3) * 15f) * u, (8f + LabRnd(i + 4) * 6f) * u);
            }
        }

        private LabTone LabRivalTone()
        {
            int ink = BandRgb(CastBand(LabRival()));
            return new LabTone(GlassMix(ink, 0x05070d, .5f), ink, 0xffffff, 0xffffff);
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
            if (FoeLineUp) { AnimateFoeLine(age, total); return; }
            var g = _igBand.Lab;
            PumpLongGoal(g, age, total);
            PumpLabWord(g);
            g.Seen = Environment.TickCount;
            float leave = Mathf.Clamp01(1f - (total - age) / LabLeave);   // 0 until the last half second
            if (_igMode == IgMode.BandPullback) { g.Stage.Pose(0, 0, 1f - Mathf.Clamp01(age / (float)IgBandPullback)); return; }
            float pre = g.Folded ? 0f : LabPre(g.Kind), t = age - pre, u = g.U;
            bool settled = t > 1.9f && g.WordJob == null && age > g.LongAt + .6f, wait = g.Kind == LabKind.Check && !g.Folded;
            if (wait) g.Wait.Pose(Mathf.Sin(age * 2.4f) * (g.PlateW * .5f - 112f) * u, 0, LabSeg(age, .5f, .3f) * (1f - leave));   // one small box while the check runs
            if (g.Settled && settled && leave <= 0f) return;   // nothing left to move: no writes until the end
            g.Settled = settled;
            if (!wait) g.Wait.Hide();
            float shake = pre > 0f && age < .26f ? Mathf.Sin(age / .26f * 18f) * (1f - age / .26f) * (g.Kind is LabKind.Hat or LabKind.Many ? 11f : 7f) * u : 0f;
            g.Stage.Pose(shake * .6f, shake, g.Folded ? 1f - leave : 1f);
            if (g.Folded) { g.FoldBar.Pose(0, 0, LabOut(LabSeg(age, 0f, .2f))); return; }

            // In: the field opens from its middle, the sheet goes on to both sides, the letters rise, the score rolls over. Out: the same way back.
            float shut = LabSeg(leave, .5f, .5f), back = LabSeg(leave, 0f, .6f), pop = g.Keep ? 1f : LabOut(LabSeg(age, 0f, .26f));
            float grown = g.More <= 0f ? 1f : LabBack(LabSeg(age, g.LongAt, .5f)), lack = (1f - grown) * g.More;   // units it still has to stretch
            g.Plate.Pose(0, 0, age <= 0f && !g.Keep ? 0f : 1f - shut * shut, pop * (1f - shut * shut * shut) * (1f - lack / (LabWide + g.More)), 0f, 1f);
            float sheet = (g.Keep ? 1f : LabOut(LabSeg(age, .16f, .38f))) * (1f - back * back * back), faces = (g.Keep ? 1f : LabSeg(age, .34f, .24f)) * (1f - LabSeg(leave, 0f, .3f));
            float roll = LabOut(g.Keep ? LabSeg(t, .25f, .4f) : LabSeg(t, .6f, .45f)), grow = LabOut(g.Keep ? 1f : LabSeg(t, .8f, .35f));
            float half = (SheetWide + g.More) * .5f * u;
            for (int i = 0; i < 2; i++)
            {
                bool his = (i == 0) == _igHomeScored; float inner = i == 0 ? 1f : -1f;
                g.Wings[i].Pose(inner * lack * .5f * u, 0, sheet > 0f ? 1f : 0f);
                g.Grounds[i].Pose(inner * (1f - sheet) * half * .5f, 0, 1f, sheet, 0f, 1f);
                (i == 0 ? g.HomeCrest : g.AwayCrest).Pose(0, 0, faces);
                g.Digits[i].Pose(0, 0, faces * (his || g.Kind == LabKind.Cancel ? 1f : .5f));
                g.Mark[i].Pose(-inner * (1f - grow) * SheetSide * .5f * u, 0, grow > 0f ? faces : 0f, grow, 0f, 1f);
                float value = i == 0 ? g.OldHome + (g.Home - g.OldHome) * roll : g.OldAway + (g.Away - g.OldAway) * roll;
                g.RollDigit(i, -value * g.DigitH * u);
            }
            int count = g.WordMap?.Length ?? 0;
            for (int i = 0; i < count && i < LabLetters; i++)
            {
                if (g.WordMap[i].W == 0) continue;
                float p = LabOut(LabSeg(t, (g.Keep || pre > 0f ? .05f : .18f) + i * Mathf.Min(.03f, .3f / count), .24f));
                g.Letters[i].Pose(0, (1f - p) * 128f * u, p > 0f ? 1f : 0f);
            }
            float word = g.WordMap == null && t > 0f && g.WordJob == null ? LabOut(LabSeg(t, .06f, .2f)) : 0f;
            g.WordText.Pose(0, 0, word);
            float tag = LabOut(LabSeg(t, .5f, .22f));
            g.Tag.Pose(0, (1f - tag) * 14f * u, tag * (1f - back));
            for (int i = 0; i < 4; i++)
            {
                float p = LabSeg(t, .7f + i * .13f, .24f);
                g.Mins[i].Pose(0, 0, p * 2f * (1f - back), .4f + .6f * LabBack(p));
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
                        g.Balls[i].Pose(0, -(1f - b) * 170f * u, p * 2f * end, 1f, (1f - b) * 300f);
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
                    g.Cut.Pose(0, 0, end * (p < 1f ? 1f : 0f), 1f - p, 0f, 1f);
                    break;
                }
                case LabKind.Back:
                {
                    // The rival's colour is pushed off the plate by ours.
                    float p = LabOut(LabSeg(t, .3f, .34f));
                    g.Cover.Pose(p * w, 0, p < 1f ? LabSeg(t, .1f, .08f) : 0f);
                    BandRect(g.CoverArt, -p * w, 0, w, h);   // the art stands still while its window slides off
                    g.Sweep.Pose(p * (w - 108f * u), 0, p is > 0f and < 1f ? .95f : 0f);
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
                        g.RowText[0].text = (tick == 1 ? "2  " : "1  ") + SceneWords.Say("지금까지 1위");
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
                    }
                    g.BigA.Pose(0, 0, LabSeg(t, .04f, .08f) * end, 1f + .12f * Mathf.Sin(LabSeg(t, .62f, .16f) * Mathf.PI));
                    break;
                }
            }
        }
    }
}
