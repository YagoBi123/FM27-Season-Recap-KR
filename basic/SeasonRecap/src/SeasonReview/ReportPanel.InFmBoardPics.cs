using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text.Json;

namespace SeasonReview
{
    // board-plus-fm-v1: what a page says about its picture (fmPic() in live/mod-infm.js), and the drawn card made of it. A value that is
    // missing or out of place gives no picture: the page then shows its rows, as before.
    internal sealed partial class ReportPanel
    {
        private sealed class BoardPic
        {
            internal readonly record struct Man(string Name, string Who, string Value, string Unit, int No, float Part);
            internal readonly record struct Two(string Name, int A, int B);
            internal readonly record struct Runner(string Name, string Who, uint Id, int Place, int Goals, int Today, bool Ours);
            internal readonly record struct Rail(string Name, string Value, float Is, float Usual);
            // board-set-v1: one man (Cells at his right, or Goal), three of them, a bar for each side, the ways of scoring
            internal readonly record struct Someone(string Name, string Who, string Value, string Unit, int No, int Goal, bool Hot, bool Theirs, bool Lit, BoardArt.Story.Figure[] Cells);
            internal Someone[] Some = Array.Empty<Someone>();
            internal (string Said, string Left, float Part, bool Whole)[] Bars = Array.Empty<(string, string, float, bool)>();
            internal (string Over, string Said, string After, bool Lit, char End)[] Plates = Array.Empty<(string, string, string, bool, char)>(); internal bool Mark;   // board-far-v1: small plates (Mark: the last matches), sums (Mark: the opponent's)
            internal string[] Words = Array.Empty<string>(); internal int CardsA, CardsB;
            internal string Kind = "", Big, Unit = "", From, To, Minute;
            internal Man[] Men = Array.Empty<Man>();
            internal Two[] Twos = Array.Empty<Two>();
            internal Rail[] Rails = Array.Empty<Rail>();
            internal Runner[] Field = Array.Empty<Runner>();
            internal float[] Swing; internal int At; internal float Now;
            internal (string Name, string Score, BoardArt.Goal[] Goals)[] Meetings;

            internal static BoardPic Read(JsonElement card)
            {
                if (!card.TryGetProperty("pic", out var p) || p.ValueKind != JsonValueKind.Object) return null;
                try
                {
                    var c = new BoardPic { Kind = JsonStr(p, "t") ?? "", Big = JsonStr(p, "big") is { } big ? PlainSpaces(big) : null, Unit = DeskString(p, "bu") };
                    switch (c.Kind)
                    {
                        case "crew": case "man": case "tally": case "ace": c.Men = List(p, "L", 3, e => new Man(DeskString(e, "n"), JsonStr(e, "w"), DeskString(e, "v"), DeskString(e, "u"), (int)Of(e, "no"), Of(e, "p"))); if (c.Men.Length == 0) return null; break;
                        case "tw": break;
                        case "solo": case "trio":
                            c.Some = List(p, "L", 3, e => new Someone(DeskString(e, "n"), JsonStr(e, "w"), DeskString(e, "v"), DeskString(e, "u"), (int)Of(e, "no"), (int)Of(e, "g"), Of(e, "h") > 0f, Of(e, "o") > 0f, Of(e, "me") > 0f,
                                List(e, "x", 3, x => new BoardArt.Story.Figure { Value = DeskString(x, "v"), Name = DeskString(x, "k") })));
                            if (c.Kind == "trio" ? c.Some.Length < 2 : c.Some.Length is < 1 or > 2) return null; break;
                        case "sides": c.Bars = List(p, "L", 2, e => (DeskString(e, "a"), DeskString(e, "b"), Of(e, "p"), Of(e, "whole") > 0f)); if (c.Bars.Length == 0) return null; break;
                        case "cells":
                            c.Mark = Of(p, "five") > 0f; c.Plates = List(p, "L", c.Mark ? 5 : 3, e => (DeskString(e, "a"), DeskString(e, "v"), DeskString(e, "h"), Of(e, "on") > 0f, (JsonStr(e, "c") ?? "d")[0]));
                            if (c.Plates.Length < 2) return null; break;
                        case "figs":
                            c.Mark = Of(p, "foe") > 0f; c.Plates = List(p, "L", 2, e => (DeskString(e, "k"), DeskString(e, "v"), DeskString(e, "u"), false, ' ')); if (c.Plates.Length == 0) return null;
                            if (p.TryGetProperty("tail", out var tail) && tail.ValueKind == JsonValueKind.Object) c.Words = new[] { DeskString(tail, "v"), DeskString(tail, "k") };
                            c.Some = new[] { new Someone("", null, "", "", 0, 0, false, false, false, List(p, "x", 2, x => new BoardArt.Story.Figure { Value = DeskString(x, "v"), Name = DeskString(x, "k") })) }; break;
                        case "ways": c.Bars = List(p, "L", 3, e => (DeskString(e, "k"), "", Of(e, "p"), false)); if (c.Bars.Length < 2) return null; break;
                        case "fouls": c.CardsA = (int)Of(p, "a"); c.CardsB = (int)Of(p, "b"); break;
                        case "late":
                            c.Words = new[] { DeskString(p, "v"), DeskString(p, "u"), DeskString(p, "h"), DeskString(p, "s") }; string[] score = List(p, "sc", 2, e => e.GetString() ?? "");
                            if (c.Words[0] == "" || score.Length != 2) return null; c.Words = new[] { c.Words[0], c.Words[1], c.Words[2], c.Words[3], score[0], score[1] }; break;
                        case "boot":
                            c.Field = List(p, "L", 3, e => new Runner(DeskString(e, "n"), JsonStr(e, "w"), e.TryGetProperty("id", out var id) && id.ValueKind == JsonValueKind.Number && id.TryGetUInt32(out uint one) ? one : 0, (int)Of(e, "rk"), (int)Of(e, "v"), (int)Of(e, "td"), Of(e, "me") > 0f));
                            if (c.Field.Length != 3 || Array.FindAll(c.Field, r => r.Ours).Length > 1) return null; break;
                        case "mo":
                            c.Swing = List(p, "v", 24, e => Fine(e.GetSingle())); c.At = (int)Of(p, "at"); c.Minute = DeskString(p, "k");
                            if (c.Swing.Length < 3 || c.At < 0 || c.At > c.Swing.Length) return null; break;
                        case "pitch": c.From = DeskString(p, "a"); c.To = DeskString(p, "b"); if (!Shape(c.From) || !Shape(c.To)) return null; break;
                        case "avg": c.Rails = List(p, "L", 3, e => new Rail(DeskString(e, "k"), DeskString(e, "v"), Of(e, "is"), Of(e, "m"))); if (c.Rails.Length < 2) return null; break;
                        case "cost": c.Rails = new[] { new Rail("", DeskString(p, "ta"), Of(p, "a"), -1f), new Rail("", DeskString(p, "tb"), Of(p, "b"), -1f) }; if (c.Rails[0].Value == "" || c.Rails[1].Value == "") return null; break;
                        case "same":
                            c.Now = Of(p, "now"); c.Meetings = List(p, "L", 2, e => (DeskString(e, "k"), DeskString(e, "sc"), List(e, "g", 8, g => new BoardArt.Goal { Minute = Math.Clamp(Fine(g[0].GetSingle()), 0f, 130f), Ours = g[1].GetInt32() == 1 })));
                            if (c.Meetings.Length != 2) return null; break;
                        default: return null;
                    }
                    c.Twos = List(p, "tw", 3, e => new Two(DeskString(e, "k"), (int)Of(e, "a"), (int)Of(e, "b")));
                    return c.Kind == "tw" && c.Twos.Length == 0 ? null : c;
                }
                catch (Exception e) when (e is FormatException or InvalidOperationException or IndexOutOfRangeException or OverflowException) { return null; }

                static float Fine(float v) => float.IsFinite(v) ? v : throw new FormatException("number");
                static float Of(JsonElement e, string key) => e.TryGetProperty(key, out var v) && v.ValueKind == JsonValueKind.Number ? Math.Clamp(Fine(v.GetSingle()), 0f, 9999f) : 0f;
                static bool Shape(string s) { int men = 0, lines = 0; foreach (string part in s.Split('-')) { if (part.Length != 1 || part[0] is < '1' or > '7') return false; men += part[0] - '0'; lines++; } return men == 10 && lines is >= 2 and <= 5; }
                static T[] List<T>(JsonElement e, string key, int most, Func<JsonElement, T> one)
                {
                    if (!e.TryGetProperty(key, out var a) || a.ValueKind != JsonValueKind.Array) return Array.Empty<T>();
                    var made = new List<T>(); foreach (var x in a.EnumerateArray()) { if (made.Count == most) break; made.Add(one(x)); }
                    return made.ToArray();
                }
            }

            internal bool Can(BoardArt art)
            {
                if (!art.Can(Big) || !art.Can(Unit) || !art.Can(Minute)) return false;
                foreach (var m in Men) if (!art.Can(m.Name) || !art.Can(m.Value) || !art.Can(m.Unit)) return false;
                foreach (var m in Some)
                {
                    if (!art.Can(m.Name) || !art.Can(m.Value) || !art.Can(m.Unit)) return false;
                    foreach (var x in m.Cells) if (!art.Can(x.Value) || !art.Can(x.Name)) return false;
                }
                foreach (var b in Bars) if (!art.Can(b.Said) || !art.Can(b.Left)) return false;
                foreach (var c in Plates) if (!art.Can(c.Over) || !art.Can(c.Said) || !art.Can(c.After)) return false;
                foreach (string w in Words) if (!art.Can(w)) return false;
                foreach (var t in Twos) if (!art.Can(t.Name)) return false;
                foreach (var r in Field) if (!art.Can(r.Name)) return false;
                foreach (var r in Rails) if (!art.Can(r.Name) || !art.Can(r.Value)) return false;
                if (Meetings != null) foreach (var m in Meetings) if (!art.Can(m.Name) || !art.Can(m.Score)) return false;
                return true;
            }
        }

        /// <summary>The key a photo is found under: one of ours by his name, another club's man by "#" and his ID.</summary>
        private static string AnyFace(string who) => who is { Length: > 1 } && who[0] == '#' ? who : ArtFace(who);
        private static string ShirtNo(int no) => no is > 0 and < 100 ? ScoreText(no) : null;

        private static BoardArt.Card ArtPicture(BoardArt art, BoardModel page)
        {
            var p = page.Pic; if (!p.Can(art)) return null;
            int ours = InFmLook.Rgb(BoardColor(page.C1, ArtInk(0x7a2a9a))), theirs = InFmLook.Rgb(BoardColor(page.C2, ArtInk(0x7d3535)));
            var twos = Array.ConvertAll(p.Twos, t => new BoardArt.Two { Name = t.Name, A = t.A, B = t.B });
            BoardArt.Player Player(BoardPic.Man m) => new() { Name = m.Name, Who = ArtFace(m.Who), Value = m.Value, Unit = m.Unit, No = ShirtNo(m.No), Ink = ours };
            if (p.Kind == "ace")
            {
                if (p.Men.Length != 2 || twos.Length == 0 || !Has(page.A) || !Has(page.B)) return null;
                return new BoardArt.Ace { Tag = page.Tag, A = page.A, B = page.B, NameA = p.Men[0].Name, NameB = p.Men[1].Name, Lean = ArtLean(page.A, page.B), WhoA = ArtFace(p.Men[0].Who), WhoB = AnyFace(p.Men[1].Who), NoA = ShirtNo(p.Men[0].No), NoB = ShirtNo(p.Men[1].No), InkA = ours, InkB = theirs, Rows = twos };
            }
            if (p.Kind == "boot")
                return new BoardArt.Chase { Tag = page.Tag, Men = Array.ConvertAll(p.Field, r => new BoardArt.Chase.Man { Name = r.Name, Who = (r.Ours ? ArtFace(r.Who) : null) ?? (r.Id != 0 ? "#" + r.Id.ToString(CultureInfo.InvariantCulture) : null), Place = r.Place, Goals = r.Goals, Today = r.Today, Ours = r.Ours }) };
            if (p.Kind == "crew")
                return new BoardArt.Squad { Tag = page.Tag, Men = Array.ConvertAll(p.Men, m => new BoardArt.Squad.Man { Name = m.Name, Who = ArtFace(m.Who) ?? m.Name, Value = m.Value, Unit = m.Unit, Part = m.Part, Ink = -1, No = ShirtNo(m.No), Shirt = ours }) };
            BoardArt.Solo.Man Alone(BoardPic.Someone m) => new() { Name = m.Name, Who = AnyFace(m.Who), Value = m.Value, Unit = m.Unit, No = ShirtNo(m.No), Hot = m.Hot, Theirs = m.Theirs, Shirt = m.Theirs ? theirs : ours };
            switch (p.Kind)
            {
                case "solo": return new BoardArt.Solo { Tag = page.Tag, One = Alone(p.Some[0]), Pair = p.Some.Length > 1, Two = p.Some.Length > 1 ? Alone(p.Some[1]) : default, Cells = p.Some[0].Cells, Goal = p.Some[0].Goal is >= 2 and <= 30 ? p.Some[0].Goal : 0 };
                case "trio": return new BoardArt.Trio { Tag = page.Tag, Theirs = p.Some[0].Theirs, Men = Array.ConvertAll(p.Some, m => new BoardArt.Trio.Man { Name = m.Name, Who = AnyFace(m.Who), Value = m.Value, Unit = m.Unit, No = ShirtNo(m.No), Lit = m.Lit, Shirt = m.Theirs ? theirs : ours }) };
                case "sides": return new BoardArt.Sides { Tag = page.Tag, Whole = p.Bars[0].Whole, Rows = Array.ConvertAll(p.Bars, b => new BoardArt.Sides.Row { Said = b.Said, Rest = b.Left, Part = b.Part }) };
                case "cells": return new BoardArt.Plates { Tag = page.Tag, Five = p.Mark, Cells = Array.ConvertAll(p.Plates, c => new BoardArt.Plates.Cell { Over = c.Over, Said = c.Said, After = c.After, Lit = c.Lit, End = c.End }) };
                case "figs": return new BoardArt.Sums { Tag = page.Tag, Theirs = p.Mark, Tail = p.Words.Length > 1 ? p.Words[0] : "", TailName = p.Words.Length > 1 ? p.Words[1] : "", Cells = p.Some[0].Cells, Rows = Array.ConvertAll(p.Plates, r => new BoardArt.Sums.Sum { Name = r.Over, Value = r.Said, Unit = r.After }) };
                case "ways": return new BoardArt.Ways { Tag = page.Tag, Rows = Array.ConvertAll(p.Bars, b => new BoardArt.Ways.Row { Name = b.Said, Part = (int)Math.Round(b.Part) }) };
                case "fouls": return Has(page.A) && Has(page.B) ? new BoardArt.Fouls { Tag = page.Tag, A = page.A, B = page.B, CardsA = p.CardsA, CardsB = p.CardsB } : null;
                case "late": return new BoardArt.Late { Tag = page.Tag, Left = p.Words[0], Under1 = p.Words[1], Head = p.Words[2], Warn = p.Words[3], Score = new[] { p.Words[4], p.Words[5] } };
            }
            float Share(float v, float usual) => 100f * v / (Math.Max(1f, Math.Max(v, usual)) * 1.12f);
            BoardArt.View side = p.Kind switch
            {
                "man" => new BoardArt.OneMan { Man = Player(p.Men[0]) },
                "tally" => new BoardArt.Tally { Men = Array.ConvertAll(p.Men, Player) },
                "tw" => new BoardArt.Pairs { Rows = twos },
                "mo" => new BoardArt.Swing { Values = p.Swing, At = p.At, Minute = p.Minute },
                "pitch" => new BoardArt.Shapes { From = p.From, To = p.To },
                "avg" => new BoardArt.Rails { Rows = Array.ConvertAll(p.Rails, r => new BoardArt.Rails.Row { Name = r.Name, Value = r.Value, Part = Share(r.Is, r.Usual), Usual = Share(r.Usual, r.Is) }) },
                "cost" => new BoardArt.Rails { Rows = new[] { new BoardArt.Rails.Row { Name = "", Value = p.Rails[0].Value, Part = p.Rails[0].Is, Usual = -1f, Crest = 1 }, new BoardArt.Rails.Row { Name = "", Value = p.Rails[1].Value, Part = p.Rails[1].Is, Usual = -1f, Crest = 2 } } },
                "same" => new BoardArt.Meeting { Now = p.Now, Rows = Array.ConvertAll(p.Meetings, m => new BoardArt.Meeting.Row { Name = m.Name, Score = m.Score, Goals = m.Goals }) },
                _ => null
            };
            return side == null ? null : new BoardArt.Proof { Tag = page.Tag, Head = page.Main ?? "", Sub = page.Sub ?? "", Big = Has(p.Big) ? p.Big : null, Unit = p.Unit, Shows = side };
        }
    }
}
