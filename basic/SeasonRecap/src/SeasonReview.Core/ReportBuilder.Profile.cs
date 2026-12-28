using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // The season's three hashtags and the manager's profile card. Both only use figures the
    // report already has (achievements, the league table, the career journal), so nothing new
    // is read from the game.
    internal sealed partial class ReportBuilder
    {
        /// <summary>Earned achievements that make a good tag, strongest first.</summary>
        private static readonly string[] KeywordBadges =
        {
            "invincible", "treble", "wiretowire", "double", "champion", "promotion", "lastdaytitle", "photofinish", "lastdayescape",
            "underdog", "survivor", "rise", "unbeaten", "cupwinner", "instantimpact", "homecoming", "winrun", "unbeatenrun",
            "goalmachine", "youngguns", "comeback", "collapse", "entertainers", "parkthebus", "cleansheets", "drawtrain",
            "sellingclub", "bigspender", "heavenhell", "christmaslast", "onlyonce", "stairway", "mirror", "hangover", "slowstart",
        };

        private void AddSeasonKeywords(ReportSection section)
        {
            var tags = SeasonKeywords();
            if (tags.Count == 0) return;
            var block = new Keywords { Title = _s.Get("keyword.title") };
            // recap-glory-v1: a tag a stamp already says (#우승 under '리그 우승') is left out here, never in the season's data.
            var stamped = new HashSet<string>(_stampedKeywords.Select(id => _s.Get("keyword." + id)), StringComparer.Ordinal);
            block.Items.AddRange(tags.Where(t => !stamped.Contains(t)));
            if (block.Items.Count == 0) return;
            section.Add(block);
        }

        private List<string> _keywords;

        /// <summary>Up to three hashtags for the season, strongest first.</summary>
        private List<string> SeasonKeywords()
        {
            if (_keywords != null) return _keywords;
            var tags = new List<string>();
            void Tag(string key)
            {
                if (tags.Count >= 3) return;
                string text = _s.Get("keyword." + key);
                if (!string.IsNullOrWhiteSpace(text) && !tags.Contains(text)) tags.Add(text);
            }

            var (badges, _) = SeasonAchievements();
            var earned = new HashSet<string>(badges.Select(b => b.Id), StringComparer.Ordinal);
            foreach (var id in KeywordBadges)
            {
                if (!earned.Contains(id)) continue;
                // Several titles say the same thing: the strongest one is enough.
                if (id == "champion" && (earned.Contains("invincible") || earned.Contains("treble") || earned.Contains("double") || earned.Contains("wiretowire"))) continue;
                if (id == "unbeaten" && earned.Contains("invincible")) continue;
                if (id == "unbeatenrun" && (earned.Contains("invincible") || earned.Contains("unbeaten"))) continue;
                if (id == "survivor" && earned.Contains("lastdayescape")) continue;
                Tag(id);
            }

            string zone = SeasonHistory.OwnZone(_d);
            if (zone == "down") Tag("relegated");
            var league = LeagueMatches();
            if (league.Count >= 15)
            {
                double scored = league.Sum(m => m.GoalsFor) / (double)league.Count;
                double conceded = league.Sum(m => m.GoalsAgainst) / (double)league.Count;
                if (scored >= 2.2) Tag("attack");
                if (conceded <= 0.8) Tag("defence");
                if (_d.Total != null && _d.Total.Drawn >= 14) Tag("draws");
            }
            int youthApps = _d.Squad.Where(p => p.Age > 0 && p.Age <= 21).Sum(p => p.Appearances);
            int allApps = _d.Squad.Sum(p => p.Appearances);
            if (allApps >= 100 && youthApps * 5 >= allApps) Tag("youth");
            if (_d.Injuries.Count(i => i.ThisSeason) >= 30) Tag("injuries");
            if (_d.Arrivals.Count(a => !a.Loan) >= 8) Tag("rebuild");

            if (tags.Count < 3 && _d.LeaguePosition is int place && place > 0)
            {
                string text = _s.Format(_d.SeasonComplete ? "keyword.finish" : "keyword.current", ("position", N(place)));
                if (!tags.Contains(text)) tags.Add(text);
            }
            if (tags.Count < 3 && _d.Club != null)
            {
                string text = "#" + _d.Club.Replace(' ', '_');
                if (!tags.Contains(text)) tags.Add(text);
            }
            _keywords = tags.Take(3).ToList();
            _d.SeasonKeywords = _keywords.ToList();
            return _keywords;
        }

        /// <summary>The manager's career at a glance: seasons, clubs, trophies, league wins and achievement score.</summary>
        private void AddManagerProfile(ReportSection section)
        {
            var journal = _d.CareerJournal ?? new List<JournalEntry>();
            bool champion = _d.Division != null && _d.ConfirmedTitles.Contains(_d.Division);
            var clubs = journal.Select(j => j.Club).Where(c => !string.IsNullOrWhiteSpace(c)).ToList();
            if (_d.Club != null) clubs.Add(_d.Club);
            var distinctClubs = clubs.Distinct().ToList();
            int seasons = journal.Count + 1;
            int trophies = journal.Sum(j => j.Titles?.Count ?? 0) + _d.ConfirmedTitles.Count;
            int leagueTitles = journal.Count(j => j.Champion) + (champion ? 1 : 0);

            var facts = new Facts();
            // recap-tidy2-v1: the career totals above already list seasons, trophies and achievement points — not twice.
            bool totalsShown = _d.Total != null;
            if (!totalsShown) facts.Items.Add((_s.Get("mgr.seasons"), _s.Format("mgr.seasons.value", ("count", N(seasons)))));
            if (distinctClubs.Count > 0)
            {
                string names = distinctClubs.Count <= 4 ? " (" + string.Join(" → ", distinctClubs) + ")" : "";
                facts.Items.Add((_s.Get("mgr.clubs"), _s.Format("mgr.clubs.value", ("count", N(distinctClubs.Count))) + names));
            }
            if (!totalsShown) facts.Items.Add((_s.Get("mgr.trophies"), _s.Format("mgr.trophies.value", ("count", N(trophies)), ("league", N(leagueTitles)))));
            if (_d.Total != null)
            {
                int wins = journal.Where(j => j.Won.HasValue).Sum(j => j.Won.Value) + _d.Total.Won;
                facts.Items.Add((_s.Get("mgr.wins"), _s.Format("mgr.wins.value", ("count", N(wins)))));
            }
            SeasonAchievements();
            int badgeScore = journal.Where(j => j.BadgeScore.HasValue).Sum(j => j.BadgeScore.Value) + (_d.BadgeScore ?? 0);
            if (!totalsShown) facts.Items.Add((_s.Get("mgr.badges"), _s.Format("mgr.badges.value", ("count", N(badgeScore)))));
            if (_d.Total != null)
                facts.Items.Add((_s.Get("mgr.grade"), _s.Format("mgr.grade.value", ("grade", Score.Grade), ("score", N(Score.Total)))));
            var lineup = _d.MatchLineup ?? _d.Details?.Lineup;
            if (!string.IsNullOrWhiteSpace(lineup?.Formation))
                facts.Items.Add((_s.Get("mgr.formation"), lineup.ShownFormation));
            var ratings = journal.Where(j => j.ManagerScore.HasValue).Select(j => j.ManagerScore.Value).ToList();
            if (_d.Total != null) ratings.Add(Score.Total);
            if (ratings.Count >= 2)
                facts.Items.Add((_s.Get("mgr.average"), _s.Format("mgr.grade.value",
                    ("grade", ManagerRating.Grade((int)Math.Round(ratings.Average()))), ("score", N((int)Math.Round(ratings.Average()))))));

            section.Add(new Subheading { Text = _s.Get("mgr.title") });
            section.Add(facts);
            section.Add(new Note { Text = _s.Get(journal.Count == 0 ? "mgr.note.first" : "mgr.note") });
        }
    }
}
