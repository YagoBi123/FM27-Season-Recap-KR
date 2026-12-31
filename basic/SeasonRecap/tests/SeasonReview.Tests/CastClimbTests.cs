using System;
using System.Collections.Generic;
using System.Linq;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // rank-line-v1: the small card of the places at half-time
    public class CastClimbTests
    {
        private sealed class None : ICastEye { public bool Ready => false; public bool Spot(double x, double y, double high, out float sx, out float sy) { sx = sy = 0; return false; } public bool Man(int side, int no, out double x, out double y) { x = y = 0; return false; } }
        private static CastClimb Card(string id, string name, string title, params string[] rows)
        {
            var s = new CastStore.Show { Kind = "climb", Title = title, Sub = "최근 8라운드", Tag = name, League = id };
            foreach (var r in rows) { var p = r.Split('|'); s.Rows.Add(new CastStore.Row { A = p[0], B = p[1], C = p[2], On = int.Parse(p[3]) }); }
            Assert.True(CastClimb.Whole(s)); return new CastClimb { S = s, Enter = CastEnter.Of(id) };
        }
        private static CastClimb Up(string id, string name) => Card(id, name, "8라운드 만에 7위에서 4위로", "3|해솔 유나이티드|2,2,3,4,3,2,3,3|0", "4|우리 팀|7,7,6,5,6,5,4,4|1", "5|새봄 애슬레틱|4,3,2,2,4,4,5,5|0", "6|가온 원더스|5,6,7,7,7,6,7,6|0");
        private static CastClimb Far(string id, string name) => Card(id, name, "8라운드 사이 1위에서 18위로 내려왔어요", "17|A|17,16,15,14,18,16,17,17|0", "18|우리 팀|1,3,6,9,12,15,16,18|1", "19|Wolverhampton|20,20,19,20,19,20,20,19|0", "20|B|3,8,10,17,20,19,19,20|0");
        private static CastClimb First(string id, string name) => Card(id, name, "최고 1위, 최저 3위, 지금 1위", "1|우리 팀|1,2,3,2,1,1|1", "2|나|2,1,1,1,2,2|0", "3|다|3,3,2,4,3,3|0", "4|라|4,4,4,3,4,4|0");
        private static CastInk Ink(CastScene s, float t) { var k = new CastInk(); k.Begin(1456, 818); s.Frame(k, new CastTone(), new None(), t); return k; }

        [Fact]
        public void All_of_it_stays_on_the_card_and_no_words_meet()
        {
            foreach (var id in new[] { "epl", "liga", "bund", "seri", "" }) foreach (var s in new[] { Up(id, "리그"), Far(id, "리그"), First(id, "리그") })
            {
                for (float t = .5f; t < s.Length; t += .1f)
                {
                    var k = Ink(s, t); var b = k.Body; Assert.True(b.H <= 236 && b.Y + b.H <= 621, id + " " + b.H);
                    foreach (var one in k.Shapes) for (int i = 0; i < one.Count; i++) { float x = k.Points[one.From + 2 * i], y = k.Points[one.From + 2 * i + 1]; Assert.True(x > b.X - 30 && x < b.X + b.W + 1 && y > b.Y - 1 && y < b.Y + b.H + 1, id + " " + t + " " + x + "," + y); }
                }
                var end = Ink(s, 5f); var at = end.Words.Where(w => w.A > .5f).Select(w => { float wide = Math.Min(w.W, CastInk.Em(w.Text) * w.Size), x = w.Align < 0 ? w.X : w.Align == 0 ? w.X + (w.W - wide) / 2 : w.X + w.W - wide; return (w.Text, X0: x, X1: x + wide, Y0: w.Y - w.Size * .45f, Y1: w.Y + w.Size * .45f, w.Size, w.W); }).ToList();
                foreach (var a in at) { Assert.True(a.Size >= 14f || a.Text.Length == 1, a.Text); Assert.True(a.X0 >= 14 && a.X1 <= 14 + CastClimb.Wide, a.Text); Assert.True(CastInk.Em(a.Text) * a.Size <= a.W * 1.08f + 1, a.Text + " gets small"); }
                for (int i = 0; i < at.Count; i++) for (int j = i + 1; j < at.Count; j++) Assert.False(at[i].X0 < at[j].X1 && at[j].X0 < at[i].X1 && at[i].Y0 < at[j].Y1 && at[j].Y0 < at[i].Y1, at[i].Text + " over " + at[j].Text);
                Assert.Contains(end.Words, w => w.Text == "우리 팀");
            }
        }

        [Fact]
        public void The_lines_are_taken_only_when_they_are_whole()
        {
            string Post(string rows, string key) => "{\"show\":{\"key\":\"climb|" + key + "\",\"kind\":\"climb\",\"title\":\"x\",\"rows\":[" + rows + "]}}"; string Row(string b, string c, int on) => "{\"a\":\"1\",\"b\":\"" + b + "\",\"c\":\"" + c + "\",\"on\":" + on + "}";
            CastStore.Receive(Post(Row("가", "1,2,1,2", 1) + "," + Row("나", "2,1,2,1", 0), "good")); Assert.True(CastStore.Has("climb")); Assert.Equal("climb", CastStore.Take(s => s.Kind == "climb").Kind);
            foreach (var (bad, i) in new[] { Row("가", "1,2,1,2", 1) + "," + Row("나", "2,1,2", 0), Row("가", "1,2,x,2", 1) + "," + Row("나", "2,1,2,1", 0), Row("가", "1,2,1,2", 0) + "," + Row("나", "2,1,2,1", 0), Row("가", "1,2,1,99", 1) + "," + Row("나", "2,1,2,1", 0) }.Select((b, i) => (b, i)))
            { CastStore.Receive(Post(bad, "bad" + i)); Assert.False(CastStore.Has("climb"), bad); }
        }

        // SHEET=<file>, for dev/checks/cases/cast_sheet.js
        [Fact]
        public void The_climb_for_a_look()
        {
            if (Environment.GetEnvironmentVariable("SHEET") is not { Length: > 0 } file) return;
            var all = new List<object>(); void Add(CastScene s, float t) { var k = Ink(s, t); all.Add(new { kind = s.Kind, body = new[] { k.Body.X, k.Body.Y, k.Body.W, k.Body.H }, pts = k.Points.ToArray(), shapes = k.Shapes.Select(p => new object[] { p.From, p.Count, p.Rgb, p.A, p.Wide, p.Closed }), pics = Array.Empty<object>(), words = k.Words.Select(w => new object[] { w.Text, w.X, w.Y, w.W, w.Size, w.Rgb, w.A, w.Align }) }); }
            foreach (var (id, name) in new[] { ("epl", "프리미어리그"), ("liga", "라리가"), ("bund", "분데스리가"), ("seri", "세리에 A"), ("", "잉글리시 챔피언십") }) { Add(Up(id, name), 5f); Add(Far(id, name), 5f); }
            Add(First("", "K리그 1"), 5f); Add(Up("", "잉글리시 챔피언십"), 1.6f); System.IO.File.WriteAllText(file, System.Text.Json.JsonSerializer.Serialize(all));
        }
    }
}
