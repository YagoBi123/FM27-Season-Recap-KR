using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // starts-ref-v1 (GitHub #144/#207): FM's StartingAppearances/SubAppearances records, used only when they add up.
    public class StartsReadTests
    {
        private static GameRecord P(int apps, params (string K, string V)[] values)
        {
            var p = new GameRecord(); p.Values["ClubAppearancesThisSeason"] = apps.ToString();
            foreach (var (k, v) in values) p.Values[k] = v;
            return p;
        }

        [Fact] public void PlainValues() => Assert.Equal(31, SeasonDataBuilder.FmStarts(P(33, ("StartingAppearances", "31"), ("SubAppearances", "2"))));
        [Fact] public void RecordFields() => Assert.Equal(1, SeasonDataBuilder.FmStarts(P(19, ("StartingAppearances", "SI.Bindable.DynamicReference"), ("StartingAppearances.Value", "1"),
            ("SubAppearances", "SI.Bindable.DynamicReference"), ("SubAppearances.Value", "18"))));
        [Fact] public void NotAddingUpIsIgnored() => Assert.Null(SeasonDataBuilder.FmStarts(P(33, ("StartingAppearances", "120"), ("SubAppearances", "14"))));
        [Fact] public void NoSubCountIsIgnored() => Assert.Null(SeasonDataBuilder.FmStarts(P(33, ("StartingAppearances", "20"))));
        [Fact] public void OldFieldStillWins() => Assert.Equal(7, SeasonDataBuilder.FmStarts(P(10, ("ClubStartsThisSeason", "7"), ("StartingAppearances", "9"), ("SubAppearances", "1"))));
        [Fact] public void TwoUnnamedFieldsAreAmbiguous() => Assert.Null(SeasonDataBuilder.RefCount(P(1, ("X.A", "3"), ("X.B", "4")), "X"));
    }
}
