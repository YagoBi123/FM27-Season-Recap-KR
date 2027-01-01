using System;
using System.IO;
using System.Linq;
using System.Text.Json;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>form-one-v1: dev/checks/form_one.json is FM's own tactics screen written down; the app (dev/checks/form_one.cjs) and the plugin are both held to it.</summary>
    public class FormationsTests
    {
        private static JsonElement Table()
        {
            for (var at = new DirectoryInfo(AppContext.BaseDirectory); at != null; at = at.Parent)
                if (File.Exists(Path.Combine(at.FullName, "dev/checks/form_one.json")))
                    return JsonDocument.Parse(File.ReadAllText(Path.Combine(at.FullName, "dev/checks/form_one.json"))).RootElement;
            throw new FileNotFoundException("form_one.json");
        }

        [Fact]
        public void Every_shape_has_the_name_and_the_places_of_FM()
        {
            foreach (var c in Table().EnumerateArray())
            {
                string say = c.GetProperty("say").GetString(); var men = c.GetProperty("men").GetString().Split(' ');
                Assert.True(c.GetProperty("name").GetString() == Formations.Name(men), say + ": " + Formations.Name(men));
                foreach (var list in new[] { men, men.Reverse().ToArray() })   // FM's order or ours: a side that is told is never moved by it
                {
                    if (list != men && men.Distinct().Count() != men.Length) continue;
                    var rows = Formations.Rows(list, p => Formations.Read(p)).AsEnumerable().Reverse();
                    string got = string.Join(" / ", rows.Select(r => string.Join(" ", r.Men.Select(m => m.Item + "@" + (int)Math.Round(m.X) + (m.Deep ? "v" : "")))));
                    Assert.True(c.GetProperty("rows").GetString() == got, say + ": " + got);
                }
            }
        }

        [Fact]
        public void What_FM_says_wins_and_words_are_no_name()
        {
            var men = "GK DR DCR DCL WBL DMCR DMCL AML AMC AMR STC".Split(' ');
            try
            {
                Formations.Learn("임의", men); Assert.Equal("4-2-3-1", Formations.Name(men));
                Formations.Learn("4-2-2-2", men); Assert.Equal("4-2-2-2", Formations.Name(men));
            }
            finally { Formations.Forget(); }
            Assert.Equal("4-2-3-1", Formations.Digits("4-2-3-1 DM AM 넓게")); Assert.Equal("4-3-3", Formations.Digits("4-1-2-3"));
            Assert.Null(Formations.Digits("2026-09-13")); Assert.Null(Formations.Digits("4-4")); Assert.Null(Formations.Name(men.Take(9)));
        }
    }
}
