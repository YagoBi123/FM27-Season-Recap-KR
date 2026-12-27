// Paints the 정보판, the 비서, the scorer card and the records box in every overlay theme with the game's own painters, for looks.js.
// dotnet run -- <infm folder> <out.json>
using System; using System.IO; using System.Linq; using System.Collections.Generic; using System.Text.Json; using SeasonReview;
using Single = SeasonReview.Single;
const float Sc = 2f; int Shirt = Convert.ToInt32(Environment.GetEnvironmentVariable("LOOK_CLUB") ?? "1d4fa8", 16);   // the club that the sets cut from the shirt are shown in
string infm = args[0];
// LOOK_FIELDS=<folder>: only the fields of the competitions' sets (CompArt.cs) as <id>-<p|f>.ppm, for the web pieces (dev/ovt/comp.py)
if (Environment.GetEnvironmentVariable("LOOK_FIELDS") is { Length: > 0 } fields)
{
    foreach (string who in CompArt.Ids) foreach (var (name, w, h) in new[] { ("p", 152, 104), ("f", 240, 274) })
    {
        using var f = File.Create(Path.Combine(fields, who + "-" + name + ".ppm")); f.Write(System.Text.Encoding.ASCII.GetBytes($"P6\n{w * 2} {h * 2}\n255\n")); var k = CompArt.Of(who);
        for (int y = 0; y < h * 2; y++) for (int x = 0; x < w * 2; x++) { int c = k.At(x / 2.0, y / 2.0, .5, w, h); f.WriteByte((byte)(c >> 16)); f.WriteByte((byte)(c >> 8)); f.WriteByte((byte)c); }
    }
    return;
}
var plain = BoardArt.Load(File.OpenRead(Path.Combine(infm, "board-letters.bin"))); plain.AddFigures(File.OpenRead(Path.Combine(infm, "board-figures.bin")));
object P(BoardArt.Picture p) => p.Rgba == null ? null : new { p.W, p.H, b = Convert.ToBase64String(p.Rgba) };
object Part(BoardArt.Part p, int cells) => new { look = p.Look.ToString(), p.Ink, p.X, p.Y, p.W, p.H, p.Edge, p.Fill, sheet = BoardArt.SheetKey(p), cells,
    pose = p.Look is BoardArt.Look.Reel or BoardArt.Look.Dial ? BoardArt.Cell(p, 9f) : BoardArt.Pose(p, 9f), move = p.Move.ToString() };
var card = new BoardArt.Duel { Tag = "기대 득점", A = "1.84", B = "0.71", Lean = 1, Us = "우리 팀", Them = "상대 팀", Lines = new BoardArt.Duel.Line[] {
    new() { Name = "점유", A = "58%", B = "42%", Share = 58 }, new() { Name = "슈팅", A = "14", B = "6", Share = 70 }, new() { Name = "유효", A = "6", B = "2", Share = 75 } } };
const string Say = "{\"g\":\"흐름\",\"p\":[[[\"지금 흐름이 좋아요. \",0],[\"58%\",2],[\"로 공을 더 오래 갖고 있어요.\",0]]]}";
// LOOK_FACE: a picture for the faces, "<w> <h>\n" and RGBA, to look at the cards with a photo; the pictures of the settings window have none
BoardArt.Picture face = default; if (Environment.GetEnvironmentVariable("LOOK_FACE") is { Length: > 0 } raw) { var all = File.ReadAllBytes(raw); int nl = Array.IndexOf(all, (byte)10); var wh = System.Text.Encoding.ASCII.GetString(all, 0, nl).Split(' '); face = new BoardArt.Picture { W = int.Parse(wh[0]), H = int.Parse(wh[1]), Rgba = all[(nl + 1)..] }; }
string scorer = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "scorer.json"));
Single.Source = () => File.OpenRead(Path.Combine(infm, "singles.bin"));
// LOOK_SINGLES=<folder>: the coin shop's single pieces (Singles.cs) as <id>-<what>.pam, for dev/singles/sheet.py
if (Environment.GetEnvironmentVariable("LOOK_SINGLES") is { Length: > 0 } singles)
{
    float sc = float.Parse(Environment.GetEnvironmentVariable("LOOK_SCALE") ?? "2", System.Globalization.CultureInfo.InvariantCulture); var clock = System.Diagnostics.Stopwatch.StartNew();
    void Save(string name, BoardArt.Picture p) { if (p.Rgba == null) return; using var f = File.Create(Path.Combine(singles, name + ".pam")); f.Write(System.Text.Encoding.ASCII.GetBytes($"P7\nWIDTH {p.W}\nHEIGHT {p.H}\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n")); f.Write(p.Rgba); }
    BoardArt.Voice Say1(string json, BoardArt.Tone tone, Single deco, int page, bool joined = false, BoardArt.Tone row = null) { var v = BoardArt.Voice.Read(json); v.Joined = joined; v.Skin = tone; var all = v.Split(plain); var p = all[Math.Min(page, all.Length - 1)]; p.Skin = tone; p.Deco = deco; p.Row = row; return p; }
    void Voice(string id, BoardArt.Tone tone, Single deco, string json, string which, int page = 0) { var p = Say1(json, tone, deco, page); var art = plain.Faced(tone?.Wear ?? ""); Save(id + "-photo" + which, p.Portrait(art, sc, face)); Save(id + "-plate" + which, p.Plate(art, sc, "71′")); Save(id + "-words" + which, p.Words(art, sc, "71′")); }
    const string Man = "{\"g\":\"교체\",\"p\":[[[\"설영우\",1],[\" 체력이 \",0],[\"58%\",2],[\"예요. 오른쪽을 바꿔 줄 때예요.\",0]]],\"z\":{\"t\":\"man\",\"n\":\"설영우\",\"nm\":\"설영우\",\"no\":22,\"st\":[[\"58%\",\"체력\"],[\"6.4\",\"평점\"]]}}";
    foreach (string id in Single.Ids.OrderBy(v => v))
    {
        var one = Single.Of(id); var tone = one.Is == Single.Kind.Frame ? null : BoardArt.Wear(id, Shirt); var art = plain.Faced(tone?.Wear ?? ""); clock.Restart();
        switch (one.Is)
        {
            case Single.Kind.Frame: Voice(id, null, one, Say, ""); break;
            case Single.Kind.Cap: Voice(id, tone, null, Say, ""); Voice(id, tone, null, Man, "2"); break;
            case Single.Kind.Pp: Save(id + "-head", new BoardArt.Picture { W = 840, H = 84, Rgba = ConceptArt.Header(id, Shirt) }); Save(id + "-body", new BoardArt.Picture { W = 420, H = 256, Rgba = ConceptArt.Body(id) }); break;
            case Single.Kind.Other:
                Save(id + "-a", BoardArt.Line1.Note("90′", false, "레딩 1 : 2 루턴", "역전골").For(tone).Paint(art, sc, tone)); Save(id + "-b", BoardArt.Line1.Note("교체", false, "설영우", "60분 출전").Below("*체력 58%*|평점 6.4").For(tone).Paint(art, sc, tone)); break;
            case Single.Kind.Top: Save(id + "-still", art.Still(card, sc, tone, "71′")); Save(id + "-panel", BoardArt.Panel(sc, tone)); break;
            case Single.Kind.Fjc:
                var kit = BoardArt.KitFor(id, Shirt); var c = BoardArt.Scorer.Read(scorer); Save(id + "-side", art.Side(sc, kit, c.H, c.Number, face, c.Minute, c.Now, c.Name)); Save(id + "-sidebare", art.Side(sc, kit, c.H, c.Number, default, c.Minute, c.Now, c.Name)); int n = 0;
                foreach (var l in c.Layers(art, sc, kit).Concat(c.Words(art, sc, kit))) Save(id + "-l" + (n++).ToString("00") + "_" + (int)l.X + "_" + (int)l.Y, l.Picture); break;
        }
        if (clock.ElapsedMilliseconds > 60) Console.WriteLine(id + " " + clock.ElapsedMilliseconds + " ms");
    }
    var joint = Say1(Say, null, null, 0, true, BoardArt.Wear("xcat", Shirt)); Save("joined-ground", joint.Ground(sc)); Save("joined-words", joint.RowWords(plain, sc));
    return;
}
var o = new Dictionary<string, object>();
foreach (string id in (Environment.GetEnvironmentVariable("LOOK_IDS") ?? "muk bcast sprint folio orbit manga arcade depart najeon jersey alley snack bill groovy crst hanji dlab metro isle nova pure fcut term note pixel knit docu tifo tick duel frost medal debut").Split(' '))
{
    bool concept = BoardArt.KitFor(id, Shirt) != null && ConceptArt.Known(id);
    var tone = id == "muk" ? new BoardArt.Tone() : concept ? BoardArt.Wear(id, Shirt) : Look.Tone(id);
    var art = plain.Faced(tone.Wear); var parts = art.Dressed(card, tone, "71′");
    var said0 = BoardArt.Voice.Read(Say); said0.Bare = face.Rgba == null; var say = said0.Split(art)[0]; say.Skin = id == "muk" ? null : tone; var said = say.Parts(art, "71′");
    object goal = null;
    if (id == "muk" || concept)
    {
        var kit = concept ? BoardArt.KitFor(id, Shirt) : new BoardArt.Kit(); var c = BoardArt.Scorer.Read(scorer); var own = c.Parts(art, kit);
        goal = new { h = c.H, sideX = kit.Shift > 0f ? 0f : BoardArt.Scorer.SideX, side = P(art.Side(Sc, kit, c.H, c.Number, face, c.Minute, c.Now, c.Name)), layers = c.Layers(art, Sc, kit).Concat(c.Words(art, Sc, kit)).Select(l => new { l.Id, l.X, l.Y, l.W, l.H, p = P(l.Picture) }),
            sheets = art.Sheets(own, Sc, new HashSet<string>()).ToDictionary(v => v.Key, v => P(v.Value)), parts = own.Select(p => Part(p, BoardArt.SheetCells(p))) };
    }
    o[id] = new { still = P(art.Still(card, Sc, tone, "71′")), minute = P(art.Minute("71′", Sc, tone)), panel = P(BoardArt.Panel(Sc, tone)), bar = P(BoardArt.Bar(tone.Ours2, tone.Ours)), back = P(BoardArt.Bar(tone.Ours, tone.Ours2)),
        ours = P(BoardArt.Column(tone.Ours, tone.Ours2)), theirs = P(BoardArt.Column(tone.Theirs, tone.Theirs)), ball = P(BoardArt.Ball(Sc)), man = P(BoardArt.Man(Sc, tone)),
        sheets = art.Sheets(parts, Sc, new HashSet<string>(), tone).ToDictionary(v => v.Key, v => P(v.Value)), parts = parts.Select(p => Part(p, BoardArt.SheetCells(p))), goal,
        portrait = say.Bare ? null : P(say.Portrait(art, Sc, face)), lead = say.Lead, high = say.H(art), plate = P(say.Plate(art, Sc, "71′")), words = P(say.Words(art, Sc, "71′")), voiceSheets = art.Sheets(said, Sc, new HashSet<string>()).ToDictionary(v => v.Key, v => P(v.Value)),
        said = said.Select(p => Part(p, BoardArt.SheetCells(p))), head = concept ? Convert.ToBase64String(ConceptArt.Header(id, Shirt)) : null, body = concept && ConceptArt.Body(id) is { } b ? Convert.ToBase64String(b) : null };
}
File.WriteAllText(args[1], JsonSerializer.Serialize(o, new JsonSerializerOptions { IncludeFields = true }));

// ReportPanel.ArtTone for the four looks that are colours only, without Unity.
static class Look
{
    static readonly Dictionary<string, (int Bg, int Cell, int Line, int Text, int Dim, int Muted, int Accent, float Round, bool Light)> All = new() {
        ["bcast"] = (0x0A0A0C, 0x18181D, 0x24242A, 0xF4F5F7, 0xC9CCD3, 0x8B8F99, 0xF2B134, 0f, false), ["sprint"] = (0x101419, 0x1E2831, 0x34404B, 0xF6F9FA, 0xC0CBD4, 0x94A6B4, 0xDEFF48, 2f, false),
        ["folio"] = (0xF8FBFF, 0xE6EEF7, 0xBDCDDF, 0x111E33, 0x354963, 0x50627A, 0x143F87, 4f, true), ["orbit"] = (0x1B162C, 0x31264B, 0x493A67, 0xFAF8FF, 0xD8D0E7, 0xADA0C9, 0x66F0CD, 14f, false) };
    static int Mix(int a, int b, float t) { int c = 0; for (int s = 0; s < 24; s += 8) c |= (int)MathF.Round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * t) << s; return c; }
    static double Lum(int c) { double L(int v) { double x = v / 255.0; return x <= .03928 ? x / 12.92 : Math.Pow((x + .055) / 1.055, 2.4); } return .2126 * L(c >> 16 & 255) + .7152 * L(c >> 8 & 255) + .0722 * L(c & 255); }
    static double Ratio(int a, int b) { double x = Lum(a), y = Lum(b); return (Math.Max(x, y) + .05) / (Math.Min(x, y) + .05); }
    internal static BoardArt.Tone Tone(string id)
    {
        var l = All[id]; int accent = l.Accent, deep = Mix(accent, 0, .5f);
        int Ink(int c, double least) { int to = l.Light ? 0x0F0D0A : 0xFAFAFC; for (int i = 0; i <= 20; i++) if (Ratio(Mix(c, to, i / 20f), l.Bg) >= least) return Mix(c, to, i / 20f); return to; }
        return new BoardArt.Tone { Id = id, Light = l.Light, Mark = l.Light ? Ink(accent, 4.5) : 0xffc84a, Bg = l.Bg, Bg2 = Mix(l.Bg, l.Cell, .6f), Round = Math.Clamp(l.Round, 0, 10), Lit = Ink(accent, 4.5), Tag = Ink(l.Dim, 4.5), Ink = Ink(l.Text, 7), Soft = Ink(l.Dim, 4.5), Axis = Ink(l.Line, 1.8),
            Side = Mix(deep, l.Bg, .35f), Side2 = deep, Side3 = accent, Track = Mix(l.Bg, accent, .2f), Rail = Mix(l.Bg, accent, .2f), Quiet = Ink(l.Dim, 4.5), Row = Mix(l.Bg, accent, .28f), Ours = Ink(accent, 3), Ours2 = Ink(Mix(accent, l.Bg, .25f), 2), Theirs = Ink(l.Muted, 3) };
    }
}
