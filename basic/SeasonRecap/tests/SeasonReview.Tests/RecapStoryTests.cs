using System.Linq;
using System.Text.Json;
using Xunit;

namespace SeasonReview.Tests
{
    public class RecapStoryTests
    {
        private const string Sent = "{\"club\":\"우리\",\"season\":\"2028/29\",\"story\":{\"club\":\"우리\",\"season\":\"2028/29\",\"col\":{\"m\":\"#8b1e2d\",\"a\":\"#ffb52e\",\"a2\":\"bad\"},\"cards\":[" +
            "{\"k\":\"cover\",\"t\":[\"9위라던\",\"우리 팀\"],\"s\":[\"언론은 9위로 봤어요.\"]}," +
            "{\"k\":\"place\",\"go\":\"table\",\"pos\":3,\"s\":[\"승점 81점\"],\"V\":[14,18,11,3],\"lo\":[1,18],\"rec\":[[24,\"승\"],[9,\"무\"],[13,\"패\"]]}," +
            "{\"k\":\"nonsense\",\"t\":[\"?\"]},7," +
            "{\"k\":\"quiz\",\"t\":[\"올해의\",\"선수는?\"],\"P\":[{\"n\":\"A\",\"id\":1},{\"n\":\"B\",\"id\":2},{\"n\":\"C\",\"id\":3}],\"a\":1}," +
            "{\"k\":\"mvp\",\"go\":\"honours\",\"n\":\"B\",\"id\":2,\"big\":22,\"N\":[[46,\"경기\"],[22,\"골\"]]}," +
            "{\"k\":\"end\",\"T\":[[\"3위\",\"예상 9위\"],[\"81점\",\"24승 9무 13패\"],[\"80골\",\"리그 득점 1위\"]],\"mvp\":{\"n\":\"B\",\"id\":2}}]}}";

        private static RecapStory Read(string text) { using var doc = JsonDocument.Parse(text); return RecapStory.Read(doc.RootElement.GetProperty("story")); }

        [Fact]
        public void Cards_it_cannot_draw_are_left_out()
        {
            var s = Read(Sent); Assert.Equal("cover place quiz mvp end", string.Join(" ", s.Cards.Select(c => c.Kind))); Assert.Equal(0x8b1e2d, s.Main); Assert.Equal(1, RecapStory.Chapter(s.Cards[1]));
        }

        [Fact]
        public void The_quiz_never_stands_without_its_answer()
        {
            int from = Sent.IndexOf("{\"k\":\"mvp\""), to = Sent.IndexOf("{\"k\":\"end\""); var s = Read(Sent.Remove(from, to - from));
            Assert.DoesNotContain(s.Cards, c => c.Kind == "quiz");
        }

        [Fact]
        public void Nothing_comes_of_a_story_with_hardly_a_card() { Assert.Null(Read("{\"story\":{\"cards\":[{\"k\":\"cover\",\"t\":[\"a\"]}]}}")); Assert.Null(Read("{\"story\":[]}")); }

        [Fact]
        public void The_page_s_post_keeps_the_story() { Assert.True(RecapFun.Receive(Sent)); Assert.Equal(5, RecapFun.For("우리", "2028/29").Story.Cards.Length); }

        [Fact]
        public void Every_card_can_be_drawn_at_every_moment()
        {
            var s = Read(Sent); var ink = new CastInk();
            for (int i = 0; i < s.Cards.Length; i++) for (int a = -1; a < 3; a++) for (float t = 0f; t < 4f; t += .2f) { s.Draw(ink, i, t, a); Assert.NotEmpty(ink.Shapes); }
        }

        private static string WithMatch(string opponent, string date, string score, string line = "", string scorers = "")
        {
            var cards = new System.Collections.Generic.List<object>();
            for (int i = 0; i < 9; i++) cards.Add(new { k = "cover", t = "앞 장" });
            cards.Add(new { k = "end", T = new[] { new[] { "3위", "리그 순위" } } });
            cards.Add(new { k = "mine", go = "turn", o = opponent, sc = score, w = date, line, scorers });
            cards.Add(new { k = "cover", t = "범위 밖" });
            return JsonSerializer.Serialize(new { club = "고요별", season = "2028", story = new { club = "고요별", season = "2028", cards } });
        }

        [Fact]
        public void A_chosen_match_follows_the_summary_even_when_all_ten_cards_are_present()
        {
            string words = new string('꿈', 29) + "🌠" + new string('빛', 22) + "<끝>";
            var story = Read(WithMatch("구름섬", "2028-02-29", "3-1", words, "한노을 2골, 최은하"));
            Assert.Equal(11, story.Cards.Length); Assert.Equal("end", story.Cards[9].Kind);
            var last = story.Cards[10]; Assert.Equal("mine", last.Kind); Assert.Equal(-1, RecapStory.Chapter(last));
            Assert.Equal(0f, RecapStory.Moves(last)); Assert.Equal(words, string.Concat(last.Said));
            Assert.EndsWith("🌠", last.Said[0]);
            var ink = new CastInk(); story.Draw(ink, 10, 0f);
            foreach (var s in new[] { "내가 고른 한 경기", "구름섬", "3-1", "2028-02-29", "한노을 2골, 최은하", last.Said[0], last.Said[1] })
                Assert.Contains(ink.Words, word => word.Text == s);
        }

        [Fact]
        public void A_goalless_match_needs_neither_a_note_nor_scorers()
        {
            var story = Read(WithMatch("구름섬", "2028-08-09", "0-0"));
            var card = story.Cards.Last(); Assert.Equal("mine", card.Kind); Assert.Empty(card.Said); Assert.Empty(card.Lines);
            var ink = new CastInk(); story.Draw(ink, 10, 99f);
            Assert.DoesNotContain(ink.Words, w => w.Text == "우리 득점");
        }

        [Theory]
        [InlineData(" ", "2028-02-29", "0-0")]
        [InlineData("구름섬", "2028-02-30", "1-0")]
        [InlineData("구름섬", "2028-02-29", "")]
        [InlineData("구름섬", "2028-02-29", "1-X")]
        [InlineData("구름섬", "2028-02-29", "1--2")]
        public void A_bad_match_leaves_the_summary_last(string opponent, string day, string score)
        {
            var story = Read(WithMatch(opponent, day, score));
            Assert.Equal(10, story.Cards.Length); Assert.Equal("end", story.Cards.Last().Kind);
        }

        private static (int, int?, string, bool)[] Table(int pos, params (int Pos, string Zone)[] zones) => Enumerable.Range(1, 24).Select(i => (i, (int?)(92 - 2 * i), zones.FirstOrDefault(z => z.Pos == i).Zone ?? "", i == pos)).ToArray();
        private static readonly (int, string)[] Z = { (1, "champion"), (2, "up"), (3, "playoff"), (4, "playoff"), (22, "down"), (23, "down"), (24, "down") };
        private static string Kind(int pos, (int, string)[] z, string line = "", bool won = false) => SeasonFate.Of(pos, 92 - 2 * pos, Table(pos, z), line, won, 16, null)?.Kind;

        // the same cases as dev/checks/cases/season_fate_test.js
        [Fact]
        public void The_first_page_follows_the_rule_of_the_web_page()
        {
            Assert.Equal("champ", Kind(1, Z)); Assert.Equal("up", Kind(2, Z)); Assert.Null(Kind(4, Z)); Assert.Equal("up", Kind(4, Z, won: true)); Assert.Equal("up", Kind(4, Z, "승격")); Assert.Null(Kind(10, Z));
            Assert.Equal("down", Kind(23, Z)); Assert.Null(Kind(23, new (int, string)[0])); Assert.Null(Kind(19, new[] { (19, "playoff") }, won: true)); Assert.Null(Kind(1, new[] { (1, "playoff") }));
            Assert.Contains("4점이 모자랐어요", SeasonFate.Of(23, 46, Table(23, Z), "", false, 16, null).Say[1]);
        }

        // the same cases as dev/checks/cases/season_story_test.js
        [Fact]
        public void The_other_place_is_the_one_of_the_web_page()
        {
            var t = new[] { ("A", 60, 20, 50, false), ("우리", 58, 15, 45, true), ("B", 57, 13, 44, false), ("C", 30, -20, 20, false), ("D", 20, -45, 15, false) };
            Assert.Equal(3, SeasonFate.Otherwise(t, "B", 1, 0)); Assert.Equal(1, SeasonFate.Otherwise(t, "A", 0, 2)); Assert.Equal(2, SeasonFate.Otherwise(t, "C", 1, 1)); Assert.Equal(0, SeasonFate.Otherwise(t, "X", 1, 0));
        }

        [Fact]
        public void The_page_is_told_when_fm_opened_its_own_window()
        {
            Assert.StartsWith("{\"auto\":false,\"shown\":", RecapFun.WindowJson(false)); RecapFun.Shown();
            using var doc = JsonDocument.Parse(RecapFun.WindowJson(true)); Assert.True(doc.RootElement.GetProperty("auto").GetBoolean()); Assert.InRange(doc.RootElement.GetProperty("shown").GetInt32(), 0, 5);
        }
    }
}
