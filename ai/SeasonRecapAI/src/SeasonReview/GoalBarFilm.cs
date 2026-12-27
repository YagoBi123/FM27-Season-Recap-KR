using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;

namespace SeasonReview
{
    /// <summary>goal-bar-v1: a goal bar as a short film for the previews in the app (coin shop, overlay settings): the very pictures FM shows, painted here by the same
    /// GoalBar, so there is no second copy of the 16 scenes in the page. Only on request, one at a time. System only; live/mod-goalfx.js plays it.</summary>
    internal static class GoalBarFilm
    {
        private const float Rate = 30f, Length = 4.6f;
        private static readonly object One = new();
        // The same three goals as SCENES in live/mod-goalfx.js.
        private static readonly GoalFxArt.Call[] Goals =
        {
            new() { Word = "GOAL!", Home = 1 },
            new() { Kind = 1, Word = "해트트릭!", Home = 3, Away = 1, OldHome = 2, OldAway = 1, Marks = new[] { "12", "34", "88" } },
            new() { Kind = 2, Word = "실점", Home = 3, Away = 2, OldHome = 3, OldAway = 1, Plate = "against" }
        };
        /// <summary>A preview shows a competition on any day, so its logo is looked up by its own name.</summary>
        private static string NameOf(string id) => id switch
        {
            "nova" => "UEFA Champions League", "roar" => "UEFA Europa League", "road" => "UEFA Conference League", "isle" => "Premier League", "facup" => "Emirates FA Cup", "lcup" => "Carabao Cup",
            "shield" => "Community Shield", "liga" => "LaLiga", "copa" => "Copa del Rey", "sce" => "Supercopa de España", "seri" => "Serie A", "coppa" => "Coppa Italia", "sci" => "Supercoppa Italiana",
            "bund" => "Bundesliga", "pokal" => "DFB-Pokal", _ => null
        };

        /// <summary>'GB1', the length of the notes (4 bytes), the notes as JSON, then the frames, packed in one piece. still: only the complete picture.</summary>
        internal static byte[] Make(string id, int goal, bool english, float sharp, bool still, Func<string, byte[]> read = null)
        {
            if (!GoalBar.Has(id) || goal < 0 || goal >= Goals.Length) return null;
            lock (One)
            {
                var art = GoalFxArt.Load(id, read);
                if (art?.IsBar != true) return null;
                var g = Goals[goal]; string name = NameOf(id);
                var call = new GoalFxArt.Call
                {
                    Kind = g.Kind, Home = g.Home, Away = g.Away, OldHome = g.OldHome, OldAway = g.OldAway, Marks = g.Marks, Plate = g.Plate, English = english, Sharp = Math.Clamp(sharp, .25f, 1f),
                    Word = !english ? g.Word : g.Kind == 1 ? "HAT-TRICK!" : g.Kind == 2 ? "CONCEDED" : g.Word
                };
                if (read == null && name != null) { call.Logo = CompMark.Of(name); call.Parts = CompMark.Parts(id, name); }
                var scene = art.Build(call, new HashSet<string>(), false); var bar = scene.Bar; var box = scene.Items[0];
                int count = still ? 1 : (int)(Length * Rate); var crests = new List<string>(); byte[] now = scene.BarPx;
                using var film = new MemoryStream();
                using (var pack = new DeflateStream(film, CompressionLevel.Fastest, true))
                    for (int i = 0; i < count; i++)
                    {
                        float at = still ? bar.Clock(3f, 9f) : bar.Clock(i / Rate, Length); bar.Paint(now, scene.BarW, scene.BarH, at, false);
                        pack.Write(now, 0, now.Length);
                        crests.Add("[" + string.Join(",", scene.Items.Skip(1).SelectMany(e => { var c = art.BarCrest(scene, e, at); return new[] { e.X + e.W / 2f + c.X, e.Y + e.H / 2f + c.Y, e.W * c.S, c.O }; }).Select(v => v.ToString("0.##", CultureInfo.InvariantCulture))) + "]");
                    }
                string N(float v) => v.ToString("0.##", CultureInfo.InvariantCulture);
                var notes = Encoding.ASCII.GetBytes($"{{\"w\":{scene.BarW},\"h\":{scene.BarH},\"n\":{count},\"rate\":{N(Rate)},\"settle\":{N(bar.Settle)},\"box\":[{N(box.X)},{N(box.Y)},{N(box.W)},{N(box.H)}],\"crests\":[{string.Join(",", crests)}]}}");
                using var all = new MemoryStream(); all.Write(Encoding.ASCII.GetBytes("GB1")); all.Write(BitConverter.GetBytes(notes.Length)); all.Write(notes); film.WriteTo(all);
                return all.ToArray();
            }
        }
    }
}
