using System;
using System.Collections.Generic;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>fm-pane-v1 (jacob 12-23 18:45 KST picked 'B. 경기마다 한 칸'): what opens under the scorer card. One box per match (against whom, goals, rating,
    /// shots, xG; today outlined) and the first three of the scoring race, where his bar and figures step up by today's goal. The web's is paneHtml() and
    /// paneCSS in live/mod-fjcard.js; a change belongs in both. y = 0 is the card's lower edge.</summary>
    internal sealed partial class BoardArt
    {
        internal static int Between(int a, int b, float t) => Mix(a, b, t);

        internal sealed class Pane
        {
            internal const float InBox = .12f, BoxStep = .07f, InRace = .4f, InBar = .75f, InWord = 1.0f, Hidden = 16f, FootH = 20f;   // Hidden: how far the plate goes on behind the card
            private const float Gap = 8f, TopPad = 12f, NameSize = 15f, NameLeast = 13f;

            private struct Match { internal string Opp; internal int Goals; internal float? Rate, Xg; internal int? Shots; }
            private struct Man { internal int Place, Goals, WasPlace, WasGoals; internal string Name; internal bool Him; }

            private Match[] _games = Array.Empty<Match>(); private Man[] _race = Array.Empty<Man>();
            private string _head = "", _word = "";
            private float _w, _side; private string[][] _names; private bool _foot;   // set by Lay()
            internal float H { get; private set; }

            /// <summary>Null when the story has nothing for the pane.</summary>
            internal static Pane Read(string story, bool race)
            {
                if (string.IsNullOrEmpty(story)) return null;
                try
                {
                    using var doc = JsonDocument.Parse(story);
                    if (!doc.RootElement.TryGetProperty("q", out var q) || q.ValueKind != JsonValueKind.Object) return null;
                    var pane = new Pane();
                    if (q.TryGetProperty("g", out var g) && g.ValueKind == JsonValueKind.Array && g.GetArrayLength() is >= 2 and <= 5)
                    {
                        var games = new List<Match>();
                        foreach (var m in g.EnumerateArray())
                            games.Add(new Match { Opp = Short(m.GetProperty("o")), Goals = Count(m.GetProperty("g")), Rate = Of(m, "r"), Xg = Of(m, "x"), Shots = Of(m, "s") is { } shots ? (int)shots : null });
                        pane._games = games.ToArray();
                    }
                    if (race && q.TryGetProperty("k", out var k) && k.ValueKind == JsonValueKind.Object && k.GetProperty("r").GetArrayLength() is >= 2 and <= 3)
                    {
                        pane._head = Short(k.GetProperty("h")); pane._word = Short(k.GetProperty("e")); var men = new List<Man>();
                        foreach (var r in k.GetProperty("r").EnumerateArray())
                        {
                            bool him = r.GetArrayLength() > 3; string name = Short(r[1]).Trim();
                            men.Add(new Man { Place = Count(r[0]), Name = name, Goals = Count(r[2]), Him = him, WasPlace = him ? Count(r[4]) : 0, WasGoals = him ? Count(r[5]) : 0 });
                        }
                        pane._race = men.ToArray();
                    }
                    return pane._games.Length + pane._race.Length > 0 ? pane : null;
                }
                catch (Exception e) when (e is JsonException or FormatException or InvalidOperationException or KeyNotFoundException or IndexOutOfRangeException) { return null; }

                static string Short(JsonElement e) { string s = e.GetString() ?? ""; return s.Length > 80 ? throw new FormatException("long") : s; }
                static int Count(JsonElement e) { int n = e.GetInt32(); return n is < 0 or > 999 ? throw new FormatException("count") : n; }
                static float? Of(JsonElement m, string key) => m.TryGetProperty(key, out var v) && v.ValueKind == JsonValueKind.Number ? (float)v.GetDouble() : null;
            }

            internal bool Can(BoardArt art)
            {
                if (!art.Can(_head + _word + "골오늘평점슈팅xG—…")) return false;
                foreach (var m in _games) if (!art.Can(m.Opp)) return false;
                foreach (var m in _race) if (!art.Can(m.Name)) return false;
                return true;
            }

            /// <summary>Chooses the measures for a pane this wide. foot = a line of help stands at the bottom.</summary>
            internal void Lay(BoardArt art, Kit k, float width, bool foot)
            {
                _w = width; _foot = foot; _style = k.Wear?.Wear ?? ""; _side = k.Wear?.Wear is "alley" or "arcade" or "jersey" or "najeon" or "groovy" ? 22f : 18f;
                if (k.Own) _side = _style is "isle" or "seri" or "road" or "copa" or "shield" or "roar" ? 12f : 8f;
                _names = new string[_games.Length][];
                for (int i = 0; i < _games.Length; i++) _names[i] = Lines(art, _games[i].Opp, BoxW - 20f);
                H = TopPad + (_games.Length > 0 ? BoxH : 0f) + (_games.Length > 0 && _race.Length > 0 ? Gap : 0f) + (_race.Length > 0 ? 41f : 0f) + 14f + (_foot ? FootH - 4f : 0f);
            }

            private bool Joined => _style == "bill"; private string _style = "";
            private float BoxGap => Joined || _style is "liga" or "bund" or "nova" or "facup" or "dsc" or "coppa" or "sci" or "lcup" or "sce" or "pokal" ? 0f : 6f;
            private float BoxW => (_w - 2f * _side - BoxGap * (_games.Length - 1)) / Math.Max(1, _games.Length);
            private float NameH { get { foreach (var n in _names) if (n.Length > 1) return 32f; return 18f; } }
            private int Rows => (Any('r') ? 1 : 0) + (Any('s') ? 1 : 0) + (Any('x') ? 1 : 0);
            private float BoxH => 8f + NameH + 36f + 20f * Rows + 8f;
            private float RaceY => TopPad + (_games.Length > 0 ? BoxH + Gap : 0f);
            private bool Any(char what) { foreach (var m in _games) if (what == 'r' ? m.Rate != null : what == 's' ? m.Shots != null : m.Xg != null) return true; return false; }

            // One line, a little smaller when it must be, else two lines: a club is never cut while it has two words.
            private static string[] Lines(BoardArt art, string name, float room)
            {
                if (art.Measure(name, 700, NameLeast, -.4f) <= room) return new[] { name };
                int at = -1; float best = 1e9f;
                for (int i = name.IndexOf(' '); i > 0; i = name.IndexOf(' ', i + 1))
                {
                    float wide = Math.Max(art.Measure(name.Substring(0, i), 700, NameLeast, -.4f), art.Measure(name.Substring(i + 1), 700, NameLeast, -.4f));
                    if (wide < best) { best = wide; at = i; }
                }
                return at < 0 ? new[] { name } : new[] { name.Substring(0, at), name.Substring(at + 1) };
            }

            /// <summary>What each look does to the boxes and bars.</summary>
            private struct Trim { internal int Cell, Line, Today, TodayLine, Rest, Track, Goal, Bar, Mesh; internal float Round, Thick; }
            private static Trim TrimOf(Kit k)
            {
                int line = k.Line; var t = new Trim { Cell = k.Cell, Line = line, Today = k.Cell, TodayLine = k.Gold, Rest = k.Old, Track = line >= 0 ? Mix(k.Bg, line, .45f) : k.Cell, Goal = k.Gold, Bar = k.Gold, Mesh = -1, Thick = line >= 0 ? 1f : 0f };
                switch (k.Wear?.Wear)
                {
                    case "manga": t.Cell = 0xffffff; t.Line = 0x111111; t.Thick = 2.5f; t.Today = 0xffd400; t.TodayLine = 0x111111; t.Rest = 0xa9a497; t.Track = 0xddd9cd; t.Goal = 0xc30f1d; t.Bar = 0xe6202e; t.Mesh = 0xff6a5e; break;
                    case "arcade": t.Rest = 0x5d5cc4; t.Bar = 0xffc23a; t.Mesh = t.Track; break;
                    case "depart": t.Rest = 0x5f666f; t.Bar = 0xf2b500; t.Mesh = t.Track; t.Round = 4f; break;
                    case "najeon": t.Rest = 0x7a5a30; t.Line = 0x7a5a30; t.Thick = 1f; t.Round = 4f; t.Bar = 0x7fe0c0; t.Mesh = 0xd7c6f2; break;
                    case "jersey": t.Rest = Mix(k.Cell, k.Ink, .42f); t.Round = 5f; t.Mesh = Mix(k.Gold, 0x000000, .18f); break;
                    case "alley": t.Rest = 0x6a5a7c; t.Line = 0x2b8fa6; t.Thick = 1.5f; t.Round = 9f; t.Bar = 0xff5fab; t.Mesh = 0xffffff; break;
                    case "snack": t.Rest = 0xbdb8a8; t.Track = 0xe4dfd0; break;
                    case "bill": t.Cell = k.Bg; t.Today = 0xe2ddd0; t.TodayLine = -1; t.Rest = 0xa8a294; t.Track = 0xddd8ca; break;
                    case "groovy": t.Rest = 0xd3a95c; t.Round = 14f; t.Bar = 0xd9501e; t.Mesh = 0xf0a51f; break;
                    case "crst": t.Rest = Mix(k.Cell, k.Ink, .42f); t.Round = 3f; break;
                    case "hanji": t.Rest = 0xb3a68b; t.Track = 0xd8ccb2; t.Bar = 0x17130f; break;
                    case "dlab": t.Rest = 0x6a4a92; t.Track = 0x341d52; t.Bar = 0xf7478f; break;
                    case "metro": t.Rest = 0xaab2bf; t.Track = 0xdde1e8; t.Round = 3f; t.Bar = 0x1f4fd8; break;
                    case var id when CompArt.Of(id) is { } o: t.Rest = Mix(o.Track, o.Theirs, .5f); t.Track = o.Track; t.Round = Math.Min(o.Round, 8f); t.Bar = o.Hot; break;
                }
                if (k.Own)
                {
                    t.Track = Mix(k.FootBg, k.FootInk, .19f); t.Rest = Mix(k.FootBg, k.FootInk, .49f);
                    t.Bar = Math.Abs(Light(k.Accent) - Light(k.FootBg)) > .22f ? k.Accent : k.FootInk;
                    t.Goal = Contrast(t.Bar, k.FootBg) >= 4.5 ? t.Bar : k.FootInk;
                }
                return t;
            }

            private float RaceX => _side + 104f + 14f;
            private float RaceW => (_w - _side - RaceX - 14f * (_race.Length - 1)) / Math.Max(1, _race.Length);
            private float Most { get { int most = 1; foreach (var m in _race) most = Math.Max(most, m.Goals); return most; } }

            internal Layer[] Layers(BoardArt art, float scale, Kit k, string foot, string footOpen)
            {
                var list = new List<Layer>(); var t = TrimOf(k);
                // the plate: the same material as the card, its first part behind the card
                float tall = H + Hidden; var g = Canvas.Empty(_w, tall, scale); float round = k.Round * scale;
                if (k.Own)
                {
                    float corner = _style switch { "isle" => 15f, "road" or "copa" => 22f, "roar" or "shield" => 13f, _ => 0f };
                    g.Clear = true;
                    CastField(g, 0, Hidden, _w, H, k.Bg, _style, corner);
                    if (_race.Length > 0) CastField(g, 0, Hidden + RaceY - 5, _w, 52, k.FootBg, _style, corner);
                    if (_style == "facup") g.Box(_w-7,Hidden,7,H,k.Side,k.Side);
                    if (_style is "bund" or "shield" or "pokal") g.Box(0,tall-5,_w,5,k.Accent,k.Accent);
                }
                else
                {
                    for (int y = 0; y < g.H; y++) for (int x = 0; x < g.W; x++) { float a = Corner(x, y, g.W, g.H, round); if (a > 0f) g.Put(x, y, k.Bg, a); }
                    if (k.Wear != null) { Cloth(g, k.Wear.Bare(), 0f); Edge(g, 0f, k.Wear, tall, _w); }
                    else if (k.Line >= 0) Panel(g, 0f, 0f, _w, tall, k.Round, k.Bg, k.Line, 1f);
                }
                list.Add(new Layer { Id = "plate", Picture = g.Done(), W = _w, H = tall });
                for (int i = 0; i < _games.Length; i++)
                {
                    var c = Canvas.Empty(BoxW, BoxH, scale); c.Clear = true; Box(art, c, i, k, t);
                    list.Add(new Layer { Id = "box" + i, Picture = c.Done(), X = _side + i * (BoxW + BoxGap), Y = TopPad, W = BoxW, H = BoxH, At = InBox + BoxStep * i, For = .3f, Dy = 10f });
                }
                if (_race.Length > 0)
                {
                    var c = Canvas.Empty(_w - 2f * _side, 41f, scale); c.Clear = true; Race(art, c, k, t);
                    list.Add(new Layer { Id = "race", Picture = c.Done(), X = _side, Y = RaceY, W = _w - 2f * _side, H = 41f, At = InRace, For = .3f, Dy = 8f });
                    float size = 16f; while (size > 13f && art.Measure(_word, 800, size, -.5f) > 104f) size -= .5f;
                    var w = Canvas.Empty(108f, 22f, scale); w.Clear = true; CastText(art,w,_word,800,size,0f,11,107,t.Goal);
                    list.Add(new Layer { Id = "word", Picture = w.Done(), X = _side, Y = RaceY + 19f, W = 108f, H = 22f, At = InWord, For = .3f, Dy = 8f });
                    if (t.Mesh >= 0) for (int i = 0; i < _race.Length; i++) if (_race[i].Him)
                    {   // the theme's own bar, laid over the plain one once that has grown
                        float wide = Math.Max(2f, RaceW * _race[i].Goals / Most); var m = Canvas.Empty(wide, 8f, scale); m.Clear = true; Mesh(m, k.Wear.Wear, wide, t.Mesh);
                        list.Add(new Layer { Id = "mesh", Picture = m.Done(), X = RaceX + i * (RaceW + 14f), Y = RaceY + 30f, W = wide, H = 8f, At = InBar + .5f, For = .25f });
                    }
                }
                if (_foot) { Foot("foot", foot); Foot("open", footOpen); }
                {
                    for (int i=1; i<list.Count; i++)
                    {
                        var l=list[i]; l.At=0f; l.For=0f; l.Dy=0f; list[i]=l;
                    }
                }
                return list.ToArray();

                void Foot(string id, string text)
                {
                    // The two hints toggle in place. Keep a small border around the glyphs
                    // instead of uploading two almost empty textures as wide as the panel.
                    float length = art.Measure(text, 600, 15f, -.2f);
                    float width = Math.Min(_w - 2f * _side, (float)Math.Ceiling(length) + 8f);
                    var c = Canvas.Empty(width, FootH, scale); c.Clear = true;
                    art.Text(c, text, 600, 15f, (width - length) / 2f, Line(0f, FootH, 15f), k.Quiet, -.2f);
                    list.Add(new Layer { Id = id, Picture = c.Done(), X = (_w - width) / 2f, Y = H - FootH - 5f, W = width, H = FootH, At = InWord, For = .3f });
                }
            }

            private void Box(BoardArt art, Canvas g, int i, Kit k, Trim t)
            {
                bool today = i == _games.Length - 1, bill = Joined, snack = k.Wear?.Wear == "snack"; var m = _games[i]; float w = BoxW, h = BoxH, x = 10f, right = w - 10f, y = 8f;
                float lean = _style is "seri" or "dsc" ? 10 : 0;
                int body = today && k.Own ? k.TodayInk : k.Ink;
                if (k.Own)
                {
                    float cut = _style switch { "isle" => 11, "roar" => 12, "road" or "copa" => 22, "seri" or "dsc" => lean, "sci" => 3, _ => 0 };
                    int cell = today ? k.Today : BoxGap==0 && i%2==1 ? Mix(k.Cell,k.Ink,.05f) : k.Cell;
                    CastField(g,0,0,w,h,cell,_style,cut);
                    if (_style=="nova") { if(today) g.Box(0,0,w,3,k.Accent,k.Accent); else if(i>0) g.Box(0,10,1,h-20,k.Old,k.Old); }
                    if (_style=="coppa" && i>0 && !today) CastMeterVertical(g,h,k.Old);
                    if (_style=="shield") g.Box(0,0,w,3,k.Accent,k.Accent);
                    x += lean*.75f; right -= lean*.75f;
                }
                else Panel(g, 0f, 0f, w, h, t.Round, today ? t.Today : t.Cell, today ? t.TodayLine : t.Line, today && t.TodayLine >= 0 ? Math.Max(2f, t.Thick) : t.Thick);
                if (snack) g.Box(0f, 0f, w, 4f, 0xc3170f, 0xc3170f);
                if (bill) { if (i > 0) for (float d = 1f; d < h; d += 4f) g.Disc(1f, d, 1f, 0x8d887c); for (float d = 0f; d < w; d += 9f) g.Box(d, h - 2f, 5.5f, 2f, k.Ink, k.Ink); }
                bool dark = today && k.Wear?.Wear == "manga"; int quiet = dark ? k.Ink : k.Quiet, lit = dark ? k.Ink : t.Goal;
                if (k.Own) { quiet = today ? Mix(body,k.Today,.1f) : k.Quiet; lit = today ? body : k.Gold; }
                int paper = k.Own ? (today ? k.Today : k.Cell) : today ? t.Today : t.Cell;
                body = OnPaper(body, paper); lit = OnPaper(lit, paper); quiet = OnPaper(quiet, paper);
                if (_names[i].Length > 1) for (int n = 0; n < 2; n++) CastText(art,g,_names[i][n],700,NameLeast,x,y+16*n+8,right-x,body);
                else CastText(art,g,_names[i][0],700,NameSize,x,y+NameH/2,right-x,body);
                y += NameH;
                string goals = Num(m.Goals); int ink = m.Goals > 0 ? lit : quiet;
                int weight = _style=="nova" ? 600 : 900;
                float space = right-x-art.Measure("골",700,14)-4-(today?art.Measure("오늘",700,14)+3:0);
                float size = _style is "liga" or "bund" or "nova" ? 34 : 30;
                size *= Math.Min(1, Math.Max(10,space)/Math.Max(1,art.Measure(goals,weight,size)));
                float line = Line(y,36,Math.Max(16,size));
                float at = art.Text(g, goals, weight, size, x, line, ink, -1f) + 2f; art.Text(g, "골", 700, 14f, at, line, ink, -.2f);
                if (today) art.Text(g, "오늘", 700, 14f, right - art.Measure("오늘", 700, 14f, -.2f), line, lit, -.2f);
                y += 36f;
                if (Any('r')) Row("평점", m.Rate, "0.0"); if (Any('s')) Row("슈팅", m.Shots, "0"); if (Any('x')) Row("xG", m.Xg, "0.00");
                void Row(string name, float? value, string form)
                {
                    if (value == null && today) { y += 20f; return; }   // pane-late-v1: FM counts it some seconds after the goal
                    string said = value is { } v ? v.ToString(form, System.Globalization.CultureInfo.InvariantCulture) : "—"; float under = Line(y, 20f, 15f);
                    art.Text(g, name, 600, 15f, x, under, quiet, -.2f); CastText(art,g,said,700,15,x+31,y+10,right-x-31,body,1); y += 20f;
                }
            }

            private static void CastMeterVertical(Canvas c, float h, int ink)
            {
                float last=3;
                for(int i=1;i<=16;i++)
                {
                    float next=3+2*MathF.Sin(i*MathF.PI*.25f), step=(h-20)/16;
                    c.Stroke(last,10+(i-1)*step,next,10+i*step,1.5f,ink);
                    last=next;
                }
            }

            private void Race(BoardArt art, Canvas g, Kit k, Trim t)
            {
                int plain=k.Own?k.FootInk:k.Ink, muted=k.Own?OnPaper(Mix(plain,k.FootBg,.12f),k.FootBg):k.Quiet;
                CastText(art,g,_head,600,14,0,9.5f,108,muted);
                for (int i = 0; i < _race.Length; i++)
                {
                    var m = _race[i]; float x = RaceX - _side + i * (RaceW + 14f), w = RaceW; int ink = m.Him ? t.Goal : plain; string place = Num(m.Place), goals = Num(m.Goals);
                    float first = art.Measure(place, 900, 16f) + 7f, last = art.Measure(goals, 900, 20f), size = 15f, room = w - first - last - 6f, y = Line(3f, 22f, 20f);
                    if (!Rolls(m.WasPlace, m.Place)) art.Text(g, place, 900, 16f, x, y, m.Him ? ink : muted);
                    if (!Rolls(m.WasGoals, m.Goals)) art.Text(g, goals, 900, 20f, x + w - last, y, ink);
                    if (art.Measure(m.Name,700,11f) > room && m.Name.Contains(' '))
                    {
                        var lines=Lines(art,m.Name,room);
                        for (int j=0;j<lines.Length;j++) CastText(art,g,lines[j],700,12,x+first,7+j*13,room,ink);
                    }
                    else CastText(art,g,m.Name,700,size,x+first,15,room,ink);
                    if(k.Own) { CastMeter(g,_style,x,30,w,8,m.Goals/Most,t.Track,m.Him?t.Bar:t.Rest); continue; }
                    Panel(g, x, 30f, w, 8f, 0f, t.Track, -1, 0f);
                    float part = w * (m.Him ? m.WasGoals : m.Goals) / Most; if (part > 0f) Panel(g, x, 30f, part, 8f, 0f, m.Him ? t.Bar : t.Rest, -1, 0f);
                }
            }
            private static bool Rolls(int was, int now) => was > 0 && was != now;

            internal Part[] Parts(BoardArt art, Kit k)
            {
                var list = new List<Part>(); var t = TrimOf(k);
                for (int i = 0; i < _race.Length; i++)
                {
                    var m = _race[i]; if (!m.Him) continue; float x = RaceX + i * (RaceW + 14f), y = RaceY + Line(3f, 22f, 20f), from = RaceW * m.WasGoals / Most;
                    if (!k.Own && m.Goals > m.WasGoals) list.Add(new Part { Id = "bar", Look = Look.Plain, Ink = t.Bar, Move = Move.Right, X = x + Math.Max(0f, from - 1f), Y = RaceY + 30f, W = RaceW * m.Goals / Most - Math.Max(0f, from - 1f), H = 8f, At = .075f, For = .42f });
                    if (Rolls(m.WasPlace, m.Place)) art.Reels(list, "p", Num(m.Place), Num(m.WasPlace), new Strip { Size = 16f, Ink = t.Goal }, x, y, .075f);
                    if (Rolls(m.WasGoals, m.Goals)) art.Reels(list, "g", Num(m.Goals), Num(m.WasGoals), new Strip { Size = 20f, Ink = t.Goal }, x + RaceW - art.Measure(Num(m.Goals), 900, 20f), y, .075f);
                }
                return list.ToArray();
            }

            private static void Mesh(Canvas c, string wear, float w, int ink)
            {
                switch (wear)
                {
                    case "arcade": case "depart": for (float x = wear == "arcade" ? 7f : 11f; x < w; x += wear == "arcade" ? 9f : 13f) c.Box(x, 0f, 2f, 8f, ink, ink); break;
                    case "manga": for (float x = 0f; x < w + 4f; x += 8f) c.Stroke(x + 1.9f, -1f, x - 1.9f, 9f, 2.4f, ink); break;
                    case "jersey": for (float x = 2f; x < w; x += 4f) c.Box(x, 0f, 1.2f, 8f, ink, ink); break;
                    case "alley": c.Box(3f, 3f, Math.Max(1f, w - 6f), 2f, ink, ink); break;
                    case "groovy": c.Box(3f, 1.2f, Math.Max(1f, w - 6f), 2.4f, ink, ink); break;
                    case "najeon": for (int i = 0; i * 9f < w; i++) c.Shape(new[] { i * 9f, 0f, i * 9f + 9f, 0f, i * 9f + 3f, 8f }, Pearl[i * 3 % Pearl.Length]); break;
                }
            }

            /// <summary>A field with round corners and, when line is a colour, an outline inside its edge.</summary>
            private static void Panel(Canvas c, float x, float y, float w, float h, float round, int ink, int line, float thick)
            {
                float s = c.S, hw = w * s / 2f, hh = h * s / 2f, mx = x * s + hw, my = y * s + hh, r = Math.Min(round * s, Math.Min(hw, hh)); thick *= s;
                for (int j = Math.Max(0, (int)(my - hh)); j < Math.Min(c.H, my + hh); j++) for (int i = Math.Max(0, (int)(mx - hw)); i < Math.Min(c.W, mx + hw); i++)
                {
                    float qx = Math.Abs(i + .5f - mx) - hw + r, qy = Math.Abs(j + .5f - my) - hh + r, ox = Math.Max(qx, 0f), oy = Math.Max(qy, 0f), far = (float)Math.Sqrt(ox * ox + oy * oy) + Math.Min(Math.Max(qx, qy), 0f) - r, a = Clamp(.5f - far);
                    if (a > 0f) c.Blend(i, j, line < 0 || thick <= 0f ? ink : Mix(ink, line, Clamp(far + thick + .5f)), a);
                }
            }
        }
    }
}
