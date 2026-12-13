using System;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    // mgrcard-v1: the six-subject 감독 성적표 in the in-FM recap (Ctrl+F6 · 결산만) — same rules as mod-mgrcard.js.
    public class SubjectCardTests
    {
        [Fact]
        public void SummaryShowsTheSixSubjectsInKorean()
        {
            var d = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            var ko = Strings.Parse("ko", System.IO.File.ReadAllText(System.IO.Path.Combine(AppContext.BaseDirectory, "lang", "ko.txt")), TestData.English());
            var card = ReportBuilder.ComputeSubjects(d, ko);
            Assert.Equal(6, card.Subjects.Count);
            Assert.All(card.Subjects, s => Assert.True(s.Score == null || (s.Score >= 0 && s.Score <= 100), s.Key + " " + s.Score));
            Assert.All(card.Subjects, s => Assert.False(string.IsNullOrWhiteSpace(s.Why), s.Key));
            Assert.All(card.Subjects, s => Assert.DoesNotContain("[", s.Why));
            var md = MarkdownRenderer.Render(ReportBuilder.Build(d, ko, TestData.Money, "test"));
            if (card.Total != null)
            {
                Assert.Contains("감독 성적표", md);
                foreach (var k in new[] { "영입", "키우기", "임대", "살림", "성적", "기회 나누기" }) Assert.Contains(k, md);
                Assert.DoesNotContain("[subj.", md);
            }
            Console.WriteLine(string.Join("\n", card.Subjects.Select(s => s.Key + " " + s.Score + " · " + s.Why)) + "\ntotal " + card.Total + " " + card.Grade);
        }

        [Fact]
        public void GradeLettersAreTheManagerRatingOnes()
        {
            var d = SeasonDataBuilder.Build(TestData.Season(), _ => { });
            var card = ReportBuilder.ComputeSubjects(d, TestData.English());
            if (card.Total is int t) Assert.Equal(ManagerRating.Grade(t), card.Grade);
        }
    }
}
