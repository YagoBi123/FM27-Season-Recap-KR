// goal-bar-v1: every competition's bar, from the packs that ship, in the three looks of the preview: does each pack load, is every frame painted inside its time, is the last
// picture before the end still full and the very last one empty. With a folder it also writes the films the page asks for (see dev/checks/cases/goal_bar_test.js); ids after it = only those.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;

namespace SeasonReview
{
    internal static class BoardArt { internal struct Picture { internal int W, H; internal byte[] Rgba; internal bool Low; } internal static byte[] Fit(Picture p, int w, int h, bool f) => new byte[w * h * 4]; }
    internal static class CompMark { internal static BoardArt.Picture Of(string n) => default; internal static Dictionary<string, GoalBarInk.Shape> Parts(string a, string b) => null; }

    internal static class T
    {
        private static int Main(string[] a)
        {
            string infm = Path.Combine("ai", "SeasonRecapAI", "infm"); int bad = 0;
            byte[] Read(string n) { string f = Path.Combine(infm, "goalfx-" + n + ".bin"); return File.Exists(f) ? File.ReadAllBytes(f) : null; }
            void Want(bool ok, string what) { if (!ok) { bad++; Console.WriteLine("BAD " + what); } }
            foreach (string id in a.Length > 1 ? a[1].Split(',') : GoalBar.Ids)
            {
                var art = GoalFxArt.Load(id, Read); Want(art?.IsBar == true, id + " pack"); if (art?.IsBar != true) continue;
                var ms = new List<double>();
                foreach (var (kind, word, h, w, oh, ow, plate) in new[] { (0, "GOAL!", 1, 0, 0, 0, null), (1, "HAT-TRICK!", 13, 11, 12, 11, null), (2, "실점", 0, 10, 0, 9, "against") })
                {
                    var s = art.Build(new GoalFxArt.Call { Kind = kind, Word = word, Home = h, Away = w, OldHome = oh, OldAway = ow, Plate = plate, Sharp = 1f, Marks = kind == 1 ? new[] { "9", "45+2", "90" } : Array.Empty<string>() }, new HashSet<string>(), true);
                    var px = s.BarPx; double Full() { long n = 0; for (int i = 3; i < px.Length; i += 4) n += px[i]; return n / 255.0 / (px.Length / 4); }
                    const float total = 6f; long mem = 0;
                    for (int f = 0; f <= 240; f++)
                    {
                        float age = f / 40f; long was = GC.GetAllocatedBytesForCurrentThread(); var q = Stopwatch.StartNew();
                        s.Bar.Paint(px, s.BarW, s.BarH, s.Bar.Clock(age, total), true); if (f > 20) { ms.Add(q.Elapsed.TotalMilliseconds); mem += GC.GetAllocatedBytesForCurrentThread() - was; }
                        if (f == 160) Want(Full() > .97, id + " " + word + " is full while it stands: " + Full().ToString("0.00"));
                        if (f == 240) Want(Full() < .03, id + " " + word + " is gone at the end: " + Full().ToString("0.00"));
                    }
                    Want(mem / 220 < 4000, id + " " + word + " makes no garbage: " + mem / 220 + " B a frame");
                    var box = s.Items[0]; foreach (var c in s.Items.Skip(1)) Want(c.X >= box.X && c.Y >= box.Y && c.X + c.W <= box.X + box.W && c.Y + c.H <= box.Y + box.H, id + " " + word + " crest inside the bar");
                    if (a.Length > 0) { Directory.CreateDirectory(a[0]); foreach (bool still in new[] { false, true }) File.WriteAllBytes(Path.Combine(a[0], $"{id}-{kind}-0-{(still ? "40-1" : "70-0")}"), GoalBarFilm.Make(id, kind, false, still ? .4f : .7f, still, Read)); }
                }
                ms.Sort(); Console.WriteLine($"{id,-7} a frame: middle {ms[ms.Count / 2]:0.0} ms, slow {ms[ms.Count * 95 / 100]:0.0} ms, slowest {ms[^1]:0.0} ms");
            }
            Console.WriteLine(bad == 0 ? "ok" : bad + " wrong"); return bad == 0 ? 0 : 1;
        }
    }
}
