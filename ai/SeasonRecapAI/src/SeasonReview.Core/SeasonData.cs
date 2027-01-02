using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SeasonReview
{
    // Plain data for the report. No game types here, so this file can be unit tested.

    internal sealed class LeagueRecord
    {
        public int Played, Won, Drawn, Lost, GoalsFor, GoalsAgainst;
        public int Points => Won * 3 + Drawn;
    }

    internal sealed class MatchResult
    {
        public DateTime? Date;
        public string Competition, Opponent, Score;
        public bool Home, Friendly, League;
        /// <summary>A play-off match (promotion or relegation) of the club's league. The game gives
        /// it the league's competition name, so it is told apart by the fixture's IsPlayOffs flag.
        /// Never counted as a league match.</summary>
        public bool PlayOff;
        /// <summary>Level on goals and decided by a penalty shootout. <see cref="Outcome"/> stays
        /// 'D', as in the game's own records.</summary>
        public bool PenaltyWin, PenaltyLoss;
        public int GoalsFor, GoalsAgainst;
        public char Outcome => GoalsFor > GoalsAgainst ? 'W' : GoalsFor < GoalsAgainst ? 'L' : 'D';
        /// <summary>The competition stage of the fixture as the game names it ("4강", "Group Stage"…), or null.</summary>
        public string Stage;
        /// <summary>Second leg of a two-legged tie, with the aggregate (from the club's side) when the game gives it.</summary>
        public bool SecondLeg;
        public int? AggregateFor, AggregateAgainst;
        /// <summary>The crowd, when the game gives it (v5.0).</summary>
        public int? Attendance;
        /// <summary>fj-mom-recap-v1: the game's player of the match (any side), or null.</summary>
        public string Potm;
    }

    internal sealed class CupRun
    {
        public string Competition, BoardView;
        /// <summary>The play-offs of the club's league (shown with a play-off label, since the
        /// game gives them the league's name).</summary>
        public bool PlayOff;
        public MatchResult LastMatch;
        public int Played, Won, Drawn, Lost;
        /// <summary>The next fixture in this competition, when one is already scheduled.</summary>
        public MatchResult NextMatch;
    }

    internal sealed class PlayerSeason
    {
        public string Name;
        public uint? PersonId;
        public int Age, Appearances, Goals, Assists, Minutes;
        public int? Starts;
        public double AverageRating;

        /// <summary>Visible attributes (1-20) by name, e.g. "Finishing"; empty when the game gave none.</summary>
        public Dictionary<string, double> Attributes = new(StringComparer.Ordinal);
        /// <summary>attr-range-v1: attributes FM shows as a range (masking on, not fully scouted) → [low, high]; null when all exact.</summary>
        public Dictionary<string, int[]> AttrRange;
        /// <summary>The player-card rating this report gave (kept with the season's player history).</summary>
        public int? CardOverall;

        /// <summary>Out on loan this season (sent out in this season's transfers). The game's
        /// season statistics then mostly come from the loan club.</summary>
        public bool LoanedOut;
        public string LoanClub;

        /// <summary>Joined after the club's first competitive match: the game's season
        /// statistics can include matches for the previous club.</summary>
        public bool JoinedMidSeason;

        /// <summary>End of the player's contract, when the game gives it (FullContract.EndDate).</summary>
        public DateTime? ContractEnd;
        /// <summary>v5.17.1: the day he joined the club (ClubJoinDate), for 입단 몇 년 차.</summary>
        public DateTime? ClubJoined;
        /// <summary>v5.17.5: the game says he is here on loan (IsLoanIn), and from which club (OnLoanFrom.Name).
        /// Unlike the season's transfer list, this also knows loans that started last season.</summary>
        public bool? LoanIn;
        public string LoanFrom;
        /// <summary>Weekly wage in pounds, when the game gives it (FullContract.Wage).</summary>
        public double? WeeklyWage;
        /// <summary>wage-scale-v2: the wage was read from FM's display text ("1.2억 원", "€6,400"), so it is in the game's
        /// display money, not pounds; the dashboard turns it back into pounds with the game's own rate.</summary>
        public bool WageShown;
        /// <summary>Shirt number, when the game gives it (SquadNumber).</summary>
        public int? SquadNumber;
        /// <summary>v5.17.5: CA / PA, only when the person turned that on in Yagobi's settings.</summary>
        public int? Ca, Pa;
        /// <summary>Most used starting position (e.g. "DCL") and its line (0 goalkeeper … 5 striker)
        /// from the season's starting line-ups; null / -1 when the player never started.</summary>
        public string Position;
        public int PositionLine = -1;
        public int LineupStarts;
        /// <summary>form-pc-v1: starts by exact slot ("DL" 9, "DR" 8), so a man who plays both sides can go to either.</summary>
        public Dictionary<string, int> SlotStarts;

        // v5.0, for the youth part (all as the game shows them; any may be missing).
        public string BestPosition, BestRole, Height, ScoutBest, ScoutWorst, HomeGrown, Morale;
        /// <summary>v5.23: natural and secondary positions, preferred foot and each foot as FM words them (라인업 북 profile).</summary>
        public string Positions, Positions2, Foot, FootL, FootR;
        /// <summary>v5.14: condition and match sharpness in percent, as the squad screen shows them (null when the game gave none).</summary>
        public int? Condition, Sharpness;
        public string LoanClubName;
        public int? LoanApps, LoanGoals, LoanAssists;
        // v5.2: international record, and (for shortlisted players) the club and its logo id.
        public DateTime? IntDebut;
        /// <summary>The value range the club's scouts give (text as the game shows it), when known.</summary>
        public string ValueMin, ValueMax;
        /// <summary>v5.19: the scout's one-line verdict as the game words it (shown, never scored), and whether a scout is on him now.</summary>
        public string ScoutLine;
        /// <summary>world-v1: the top of FM's public value range (TransferValueRangeMaxValue, never the hidden exact value); score only.</summary>
        public double? ValueSort;
        public bool? BeingScouted;
        /// <summary>sc-stars-v1: FM's scout report for a focus-pool man (raw, see SeasonSpec.ScoutStarValues); null when the game gave none.</summary>
        public Dictionary<string, string> ScoutStars;
        /// <summary>sl-all-v1: FM ticks him as on one of our 영입 명단 (🌍 walk). stats-probe-v1: his visible season numbers (🌍 walk).</summary>
        public bool? Shortlisted;
        public Dictionary<string, double> WorldStats;
        /// <summary>next major ★ 팔로우: a scouted / shortlisted player's injury as his profile shows it (null when the game gave none).</summary>
        public bool? Injured;
        public string InjuryText;
        public int? InjuryDays;
        /// <summary>v5.19.2: came from a scout recruitment focus ("진행 중인 집중").</summary>
        public bool Focus;
        /// <summary>v5.12: the division of a shortlisted player's club, when the game gives it.</summary>
        public string DivisionName;
        public string IntCaps, ClubName, NationName;
        public int? IntApps;
        public uint? ClubId;
        public double? LoanRating;
        /// <summary>The youth team the player is in ("U18", "U21"…), or null for the first team.</summary>
        public string YouthTeam;
    }

    /// <summary>A promise the manager made to a player (v5.0).</summary>
    internal sealed class PromiseInfo
    {
        public string Title, Description, Status, Target;
        public int? DaysLeft, Percent;
        public bool Ongoing;
        public DateTime? End;
    }

    /// <summary>A youth team's match (v5.0).</summary>
    internal sealed class YouthMatch
    {
        public string Team, Competition, Opponent, Stage;
        public DateTime? Date;
        public bool Home;
        public int GoalsFor, GoalsAgainst;
    }

    /// <summary>An open issue in the dressing room (v5.0).</summary>
    internal sealed class DressingIssue
    {
        public string Description, Player, Severity;
        public int? Agreeing, Disagreeing, SeverityLevel;
    }

    internal sealed class TransferDeal
    {
        public string Player, OtherClub;
        public uint? PersonId, OtherClubId;
        public double Fee;
        /// <summary>xbook-v1: the fee with every add-on clause met (FM's transfer history shows it in brackets); null until the reader knows FM's field.</summary>
        public double? MaxFee;
        public bool Loan;
        public DateTime? Date;
        /// <summary>v5.16 (departures): where the player is now and his season there, as his profile shows it.</summary>
        public string NowClub, NowDivision, NowPosition, NowValueMin, NowValueMax;
        public uint? NowClubId;
        public int? NowAge, NowApps, NowGoals, NowAssists;
        public double? NowRating;
    }

    internal sealed class Objective
    {
        public string Name, Competition, Season, BoardView;
    }

    internal sealed class InjuryRecord
    {
        public string Player, Description, Duration;
        public uint? PersonId;
        public int? Days;
        public bool? Active;
        public bool ThisSeason = true;
        public DateTime? Date;
    }

    internal sealed class Confidence
    {
        public string Overall, Matches, Squad, Transfers, Vision;
        public List<string> Highlights = new(), Criticism = new();
    }

    internal sealed class SeasonData
    {
        public DateTime? Date;
        public string Career, CareerStart, Club, ClubLongName, Division, Season;
        /// <summary>lg-fallback-v1: the division name FM gave when none of the club's fixtures carried it and one round-robin
        /// competition clearly did (a promoted season read before FM moved the club's division); null otherwise.</summary>
        public string DivisionRead;
        /// <summary>v5.20: an older save of this career (its season is before the newest one seen): 야고비 only archives it
        /// (no achievements, badges or Y코인). See <see cref="CareerArchive"/>.</summary>
        public bool ArchiveMode;
        /// <summary>v5.20: the newest season seen in this career.</summary>
        public string LatestSeason;
        /// <summary>v5.20 (#34): the game's own save name; <see cref="Career"/> is the linked group's name when the
        /// person linked this save to another name of the same career (<see cref="CareerLinks"/>).</summary>
        public string SaveName;
        /// <summary>v5.20 (#34): archives under other save names that look like this career (same start and club).</summary>
        public List<CareerLinks.Candidate> LinkCandidates;
        /// <summary>v5.20 (#34): what the seasons copied in from linked save names count for (CareerLinks modes); null when none.</summary>
        public string LinkMode;
        /// <summary>v5.20 (#34): "club|season" of the seasons copied in from linked save names.</summary>
        public HashSet<string> ImportedSeasons;
        /// <summary>v5.20 (#34): the group's other save names (the page shows their Yagobi achievements in the achievements mode).</summary>
        public List<string> LinkMembers;
        /// <summary>v5.20: the save has seasons before this one and the person has not yet said whether to read them.</summary>
        public bool PastAsk;
        /// <summary>Country of the league (or of the club), when the game gives it.</summary>
        public string Nation;
        public bool SeasonComplete;
        /// <summary>fixtures-unread-v1 (PC 01-02: the recap opened right after a load on 27 December said '리그 종료', '0경기 남음' and
        /// '2위로 끝냈어요' for 15 s with 21 games left): no league game is listed as still to come, but the day and the games played
        /// show that the season cannot be over. FM has not given its fixtures yet.</summary>
        public bool FixturesUnread
        {
            get
            {
                if (LeagueFixturesRemaining > 0 || Date is not DateTime day || SeasonDataBuilder.SeasonStart(Season) is not DateTime start) return false;
                int played = Math.Max(Total?.Played ?? 0, Matches.Count(m => m != null && m.League && !m.Friendly));
                int rounds = !LeagueFromFixtures && LeagueSize is int teams && teams > 2 ? teams - 1 : 0;
                if (played == 0 || rounds > 0 && played >= 2 * rounds) return false;
                // A league we know is a double round robin. Of any other one, a table in the middle of a round before its eighth month says enough.
                if (LeagueRules.IsTopFlight(Division) || LeagueRules.IsLowerLeague(Division)) return day < start.AddMonths(rounds > 0 ? 11 : 9);
                return rounds > 0 && played % rounds != 0 && day < start.AddMonths(8);
            }
        }
        public bool ReadyForFinalReview => SeasonComplete && SeasonEnd.HasReachedFinalReviewDate(Season, Date);
        public SeasonDetails Details;
        public ReportArtwork Artwork;
        public List<SeasonAward> Awards = new();
        // Same read as the panel. Never fetch or update MonthBook while rendering a recap.
        [System.Text.Json.Serialization.JsonIgnore]
        internal MonthBook.Month RecapMonth;
        [System.Text.Json.Serialization.JsonIgnore]
        internal List<MonthBook.Month> RecapMonths;
        /// <summary>v5.17.5: the game's own Team of the Week, and award line-ups such as Team of the Year.</summary>
        public List<BestPick> GameTeamOfWeek = new();
        public string GameTeamOfWeekTitle;
        public List<GameAwardTeam> GameAwardTeams = new();
        internal sealed class BestPick { public string Name, Position, Team; public double? Rating; public int? Goals, Apps; }
        internal sealed class GameAwardTeam { public string Name, Period; public List<BestPick> Players = new(); }
        public readonly Dictionary<string, uint> CompetitionIds = new(StringComparer.Ordinal);
        public readonly HashSet<string> ConfirmedTitles = new(StringComparer.OrdinalIgnoreCase);
        public uint? ClubArtworkId;
        public TacticalLineup MatchLineup;
        /// <summary>rc-shape-v1: the most-used shape with the ball / without it this season and its share of the minutes (FM's count).</summary>
        public (string Shape, double? Share)? ShapeInPossession, ShapeOutOfPossession;
        public int FixturesWithArchivedTactics, FixturesWithLineupRows, ArchivedPositionRows;

        // Summary / league
        public int? LeaguePosition, MediaPrediction, LeagueSize, PointsFromTable;
        /// <summary>True when the league table could not be read and the league record was
        /// calculated from the club's results (point deductions are then not included).</summary>
        public bool LeagueFromFixtures;
        public string LeaguePositionText;
        public LeagueRecord Total, Home, Away;
        public int LongestWinningRun, LongestUnbeatenRun;
        public MatchResult BiggestWin, HeaviestDefeat; // competitive matches only
        /// <summary>Competitive games still to play, in date order (no score yet).</summary>
        public List<MatchResult> Upcoming = new();
        /// <summary>fri-next-v1: the club's next friendly with no result yet (friendlies stay out of Upcoming).</summary>
        public MatchResult NextFriendly;
        /// <summary>pre-sea-v1: every friendly of the club still to play, in fixture-list order (at most 12).</summary>
        public List<MatchResult> UpcomingFriendlies = new();
        public int LeagueFixturesRemaining;
        /// <summary>Play-off fixtures of the club without a result. The season is not complete
        /// while one is left, so the report includes the play-offs.</summary>
        public int PlayOffFixturesRemaining;
        public int CupFixturesRemaining;
        public List<MatchResult> Matches = new();
        public List<CupRun> Cups = new();
        public List<Objective> Objectives = new();
        public List<(string Team, int? Position, LeagueRecord Record, int? Points)> Standings = new();
        /// <summary>Each team's recent form as the game gave it (raw text, format checked by the dashboard).</summary>
        public readonly Dictionary<string, string> TeamFormRaw = new(StringComparer.Ordinal);
        /// <summary>The same in all competitions (the game gives it without a competition context).</summary>
        public readonly Dictionary<string, string> TeamFormAllRaw = new(StringComparer.Ordinal);
        /// <summary>Database ids of the league's clubs, for their logos in the table.</summary>
        public readonly Dictionary<string, uint> TeamIds = new(StringComparer.Ordinal);
        /// <summary>Table zone of each club from its league fate: champion, europe, up, playoff or down.</summary>
        public readonly Dictionary<string, string> TeamZones = new(StringComparer.Ordinal);

        // Players
        public List<PlayerSeason> Players = new();

        /// <summary>Players who played for the club this season (everyone except those out on loan).</summary>
        public IEnumerable<PlayerSeason> Squad => Players.Where(p => !p.LoanedOut);
        public uint? PlayerId(string name)
        {
            var matches = Players.Where(player => string.Equals(player.Name, name, StringComparison.OrdinalIgnoreCase))
                .Select(player => player.PersonId).OfType<uint>().Distinct().Take(2).ToArray();
            return matches.Length == 1 ? matches[0] : null;
        }
        public PlayerSeason PlayerOfTheSeason;
        /// <summary>Competitive matches the club played, and the appearances needed to qualify
        /// for player of the season (two thirds of them).</summary>
        public int CompetitiveMatches, PlayerOfTheSeasonMinimum;

        // Transfers (raw money is pounds; format through the game)
        public List<TransferDeal> Arrivals = new(), Departures = new();
        /// <summary>v5.16: departures of the seasons before this one (newest first), when the game gives them.</summary>
        public List<TransferDeal> PastDepartures = new();
        public double? FeesPaid, FeesReceived, NetSpend;

        // Finances
        public double? BalanceStart, BalanceEnd, WeeklyWages, WeeklyWageBudget;
        /// <summary>Budgets as the club screen shows them (weekly for wages); null when the game gave none.</summary>
        public double? TransferBudget, TransferBudgetStart, TransferBudgetNext, WageBudgetRemaining, WageBudgetNext, TransferSpend;
        public string TransferPolicy;
        public int? LoanedOutCount;
        /// <summary>The game's own accounting totals for the season (not cash: e.g. sponsorship
        /// is booked up front), and its projected profit/loss for the season.</summary>
        public double? Income, Expenditure, ProjectedProfit, PreviousIncome, PreviousExpenditure;
        public DateTime? BalanceStartDate;
        /// <summary>coffer-v1 (6.2 구단 금고): the club's balance graph as the finances screen draws it (one point a month, oldest first).</summary>
        public List<(DateTime Date, double Value)> BalanceHistory = new();
        public string FinancialStatus;
        public List<(string Name, double? Amount, string Display)> IncomeBreakdown = new(), ExpenditureBreakdown = new();
        public Dictionary<string, double> PreviousIncomeByCategory, PreviousExpenditureByCategory;

        // Injuries
        public List<InjuryRecord> Injuries = new();
        public int? Major, Moderate, Minor, Slight;
        public int? SeasonInjuryCount;
        public bool InjuryHistoryPartial;

        public Confidence Board = new(), Supporters = new();

        /// <summary>League positions recorded on game days during the season (see <see cref="SeasonHistory"/>).</summary>
        public List<PositionPoint> PositionHistory = new();
        /// <summary>The squad's statistics saved with the previous season's final review; null when none was saved.</summary>
        public List<PlayerSnapshot> PreviousPlayers;
        /// <summary>Earlier seasons of this career and club, newest first (saved with each final review).</summary>
        public List<SeasonSnapshot> PastSeasons = new();
        /// <summary>Squad statistics of the earlier recorded seasons, newest first (for club career totals).</summary>
        public List<(string Season, List<PlayerSnapshot> Players)> PastPlayers = new();
        /// <summary>The manager's earlier seasons in this career at any club, oldest first (this season excluded).</summary>
        public List<JournalEntry> CareerJournal = new();

        // v5.0: youth, promises, the dressing room and the crowd.
        public List<PlayerSeason> YouthPlayers = new();
        /// <summary>v5.2: the manager's shortlist and the club's captains.</summary>
        public List<PlayerSeason> Shortlist = new();
        /// <summary>sl-all-v1: every 영입 명단 as FM's dropdown lists it (name, count text).</summary>
        public List<(string Name, string Count, bool Default)> Shortlists = new();
        /// <summary>v5.19: the scouting pool beyond the shortlist: the game's player search list and the scouting centre's players.</summary>
        public List<PlayerSeason> SearchList = new(), ScoutedList = new();
        /// <summary>v5.13: the last fixture with its match stats, as read (the dashboard's match report).</summary>
        public GameRecord LastMatchRaw;
        /// <summary>v5.15: our team with its training read (see TrainingRead).</summary>
        public GameRecord TrainingRaw;
        /// <summary>v5.15: the youth teams with their players and training values.</summary>
        public List<GameRecord> TrainingYouthRaw = new();
        /// <summary>v5.0: the youth teams' played matches.</summary>
        public List<YouthMatch> YouthMatches = new();
        /// <summary>u21-day-v1: youth fixtures still to play (date, team, opponent) so a match day can warn about a same-day youth game.</summary>
        public List<YouthMatch> YouthUpcoming = new();
        public string Captain, ViceCaptain;
        public int? YouthIntakeDays, YouthCandidates;
        public string YouthPreviewTitle, YouthPreviewText, YouthPreviewStatus, YouthTeamName, YouthTeamName2;
        public bool YouthPreviewValid;
        public double? AverageAttendance, ExpectedAttendance;
        /// <summary>crowd-end-v1 (PC 12-27): after the season FM's average is empty and gives its guess for the year (24,452 for both). Then the mean of our own home
        /// league games counts; while the season runs FM's figure stays.</summary>
        public double? HomeCrowd
        {
            get
            {
                if (AverageAttendance is double fm && fm > 0 && !SeasonComplete && fm != ExpectedAttendance) return fm;
                var seen = Matches.Where(m => m != null && m.Home && !m.Friendly && m.Attendance > 0).ToArray(); var league = seen.Where(m => m.League).ToArray();
                if (league.Length >= 3) seen = league;
                return seen.Length >= 3 ? Math.Round(seen.Average(m => (double)m.Attendance.Value)) : AverageAttendance;
            }
        }
        /// <summary>home-ground-v1: the home ground (name, seats, year built) and season-ticket holders; null when the game gives none.</summary>
        public string StadiumName, StadiumYear;
        public int? StadiumCapacity, SeasonTicketHolders;
        public string TrainingFacilityLabel, YouthFacilityLabel;
        public int? HappinessIssueCount;
        public List<PromiseInfo> Promises = new();
        /// <summary>v5.14.2: the club's rivals by name, as the club screen lists them.</summary>
        public List<string> RivalsFierce = new(), RivalsOther = new();
        public List<DressingIssue> Issues = new();
        /// <summary>Ids of the achievements the report gave this season (set while the report is
        /// built), saved with the season summary so later seasons can tell first-time ones.</summary>
        public Dictionary<string, int> EarnedBadges = new(StringComparer.Ordinal);
        /// <summary>Achievement score of this season (set while the report is built).</summary>
        public int? BadgeScore;
        /// <summary>The season's hashtags and strongest achievement id, set by the report for the career journal.</summary>
        public List<string> SeasonKeywords = new();
        public string BestBadge;
        /// <summary>Team style code ("AHYF"), and how many signings were judged a big success; set by the report.</summary>
        public string StyleCode;
        public int? BigHits;
        /// <summary>Manager type code ("YRTA"), set by the report.</summary>
        public string ManagerType;
        /// <summary>Team of the season cards and the weekday jinx, set by the report.</summary>
        public List<TotsEntry> Tots = new();
        public int? JinxDay;
        /// <summary>Goals picked for the next season (set while the report is built).</summary>
        public List<(string Id, int Tier)> NextChallenges = new();

        /// <summary>Sections that could not be read; the report says "data unavailable" for them.</summary>
        public List<string> Unavailable = new();
    }

    /// <summary>Turns what was read from the game into report data. Never throws: a section
    /// that cannot be built is recorded as unavailable.</summary>
    internal static class SeasonDataBuilder
    {
        public static SeasonData Build(GameRecord r, Action<string> warn, bool preparingFinalReview = false)
        {
            var data = new SeasonData();
            void Section(string name, Action build)
            {
                try { build(); }
                catch (Exception e)
                {
                    data.Unavailable.Add(name);
                    warn($"Section '{name}' unavailable: {e.Message}");
                }
            }

            Section("summary", () =>
            {
                if (GameText.TryParseGameDate(r.Get("CurrentGameDate"), out var date)) data.Date = date;
                data.Career = SeasonEnd.CareerName(Text(r.Get("GameName")));
                data.CareerStart = Text(r.Get("GameStartDate"));
                data.Club = Text(r.Get(SeasonSpec.Team + ".Name"));
                data.ClubLongName = Text(r.Get(SeasonSpec.Team + ".LongName"));
                data.ClubArtworkId = TrophyPack.DatabaseId(r.Get(SeasonSpec.Club + AwardHistory.CompetitionId));
                data.Division = Text(r.Get(SeasonSpec.Division + ".Name"));
                data.Nation = Text(r.Get(SeasonSpec.Division + ".Nation.Name")) ?? Text(r.Get(SeasonSpec.Team + ".Nation.Name"));
                AddCompetitionId(data, data.Division, r.Get(SeasonSpec.Division + AwardHistory.CompetitionId));
                data.Season = Text(r.Get(SeasonSpec.Division + ".SeasonName"));
                data.LeaguePosition = Positive(Int(r.Get(SeasonSpec.Team + ".LeaguePosition")));
                data.LeaguePositionText = Text(r.Get(SeasonSpec.Team + ".LeaguePositionString"));
                if (string.IsNullOrEmpty(data.Club)) throw new InvalidOperationException("club name missing");
            });

            Section("matches", () => BuildMatches(r, data));
            try { r = SeasonClose.Settle(r, data, warn); }   // close-v1
            catch (Exception e) { warn("[close] " + e.GetType().Name + ": " + e.Message); }

            Section("media", () =>
            {
                // Only the prediction screen's own value; no value means no sentence.
                foreach (var row in r.Items(SeasonSpec.MediaPredictions))
                    if (Text(row.Get("Team.Name")) == data.Club)
                        data.MediaPrediction = Positive(Int(row.Get("MediaExpectedPosition")));
            });
            data.Unavailable.Remove("media"); // optional: never shown as "data unavailable"
            if (data.DivisionRead != null && _lgFallWarned != data.DivisionRead + ">" + data.Division)
            {
                _lgFallWarned = data.DivisionRead + ">" + data.Division;
                warn?.Invoke("League: no fixture of '" + data.DivisionRead + "'; using '" + data.Division + "' (round-robin, " + data.Matches.Count(m => m.League) + " played) as the league");
            }
            Section("league", () => BuildLeague(r, data, warn));
            if (data.FixturesUnread) data.SeasonComplete = false;   // the table says more than the fixtures alone
            bool finalReview = data.ReadyForFinalReview || (preparingFinalReview && data.SeasonComplete &&
                SeasonEnd.IsReviewPreparationDay(data.Season, data.Date));
            Section("trophies", () => ReadTitles(r, data, finalReview));
            Section("objectives", () => BuildObjectives(r, data));
            Section("transfers", () => BuildTransfers(r, data));
            Section("players", () => BuildPlayers(r, data, warn));
            Section("lineup", () => data.MatchLineup = MatchLineups.Build(r, data));
            Section("shapes", () => ReadShapes(r, data));
            data.Unavailable.Remove("shapes"); // optional: no line when FM doesn't answer
            Section("starts-check", () => StartsCheck(r, data, warn));
            Section("awards", () => data.Awards = AwardHistory.Read(r, data));
            Section("clubids", () => ClubIdBook.Read(r, (data.Career ?? "") + "|" + (data.CareerStart ?? "")));
            Section("game-teams", () => ReadGameTeams(r, data));
            Section("lastmatch", () => data.LastMatchRaw = LiveMatch.Fixture(r, SeasonSpec.MatchLast));
            Section("training", () => data.TrainingRaw = r.Items(SeasonSpec.Training).FirstOrDefault());
            Section("training-youth", () => { data.TrainingYouthRaw.AddRange(r.Items(SeasonSpec.TrainingYouth1)); data.TrainingYouthRaw.AddRange(r.Items(SeasonSpec.TrainingYouth2)); });
            Section("finances", () => BuildFinances(r, data));
            try { BuildYouthAndRoom(r, data, warn); } catch (Exception) { /* v5.0 extras are optional */ }
            // A false or missing permission means no public labels in the snapshot.
            try
            {
                var facility = r.Items("PtClubFacilities").FirstOrDefault();
                if (facility != null)   // pt-fac-v1: the club's own facility labels are public in FM (구단 > 시설)
                {
                    string Label(string prefix)
                    {
                        foreach (var suffix in new[] { ".Description" })
                        {
                            string value = Text(facility.Get(prefix + suffix));
                            if (value != null && value.Length <= 80 && value.Any(char.IsLetter)
                                && value.IndexOf('<') < 0 && value.IndexOf('>') < 0) return value;
                        }
                        return null;
                    }
                    data.TrainingFacilityLabel = Label("TrainingFacilityRating");
                    data.YouthFacilityLabel = Label("YouthFacilityRating");
                }
            }
            catch (Exception) { /* missing facility descriptions must not block the season */ }
            Section("injuries", () => InjuryHistory.Read(r, data));
            Section("confidence", () =>
            {
                data.Board = BuildConfidence(r, "Board");
                data.Supporters = BuildConfidence(r, "Supporter");
                if (!HasConfidence(data.Board) && !HasConfidence(data.Supporters))
                    throw new InvalidOperationException("no confidence data");
            });
            return data;
        }

        /// <summary>
        /// League record from the league table; when the table has no usable row for the club
        /// (as happened right after the season ended: the game had moved on to the next
        /// season's table), the record is calculated from the club's league results instead.
        /// </summary>
        internal static void BuildLeague(GameRecord r, SeasonData data, Action<string> warn)
        {
            var leagueMatches = data.Matches.Where(m => m.League).ToList();

            // Every row for the club in every table source; keep the one with the most matches.
            GameRecord own = null;
            int ownPlayed = -1;
            List<GameRecord> ownTable = null;
            foreach (var stage in TableStages(r))
            {
                var rows = stage.Items(SeasonSpec.LeagueTable);
                foreach (var row in rows)
                {
                    if (Text(row.Get("Team.Name")) != data.Club) continue;
                    int played = Int(row.Get("LeagueGamesPlayed")) ?? 0;
                    if (played <= ownPlayed) continue;
                    own = row;
                    ownPlayed = played;
                    ownTable = rows;
                }
            }

            bool tableUsable = own != null && (ownPlayed > 0 || leagueMatches.Count == 0)
                               && ownPlayed >= leagueMatches.Count;
            if (tableUsable)
            {
                data.LeagueSize = ownTable.Count;
                data.LeaguePosition = Positive(Int(own.Get("TablePosition"))) ?? data.LeaguePosition;
                data.PointsFromTable = Int(own.Get("LeaguePoints"));
                data.Total = LeagueTableRecord(own);
                if (data.Division != null && data.LeaguePosition == 1 && new[] { "LeagueFate", "LeagueFate.Name", "LeagueFate.Description" }
                    .Any(path => ConfirmedWinner(own.Get(path))))
                    data.ConfirmedTitles.Add(data.Division);
                foreach (var row in ownTable)
                {
                    string team = Text(row.Get("Team.Name"));
                    if (team != null)
                    {
                        data.Standings.Add((team, Positive(Int(row.Get("TablePosition"))), LeagueTableRecord(row), Int(row.Get("LeaguePoints"))));
                        if (row.Get("Team.RecentFormValues") is string recentForm && recentForm.Trim().Length > 0) data.TeamFormRaw[team] = recentForm.Trim();
                        if (row.Get("Team.RecentFormValuesAllComps") is string allForm && allForm.Trim().Length > 0) data.TeamFormAllRaw[team] = allForm.Trim();
                        if (TrophyPack.DatabaseId(row.Get("Team.DatabaseId") ?? row.Get("Team.Club.UniqueId")) is uint teamId) data.TeamIds[team] = teamId;
                        if (LeagueZone(Text(row.Get("LeagueFate.Name")), Text(row.Get("LeagueFate.Description")), Text(row.Get("LeagueFate"))) is string zone)
                            data.TeamZones[team] = zone;
                    }
                }
                return;
            }

            if (leagueMatches.Count == 0)
                throw new InvalidOperationException("club not found in the league table and no league results");

            warn(own == null
                ? $"League table: no row for the club in {Describe(r)}; league record calculated from results"
                : $"League table: the club's row shows {ownPlayed} matches but {leagueMatches.Count} were played ({Describe(r)}); league record calculated from results");
            data.LeagueFromFixtures = true;
            // The last matches are played but the table does not have them yet: the place it shows is not the final one.
            if (own != null && data.LeagueFixturesRemaining == 0) { data.LeaguePosition = null; data.LeaguePositionText = null; }
            data.Total = Tally(leagueMatches);
            data.PointsFromTable = null;
            data.LeagueSize = leagueMatches.Select(m => m.Opponent).Distinct().Count() + 1;
        }

        private static LeagueRecord LeagueTableRecord(GameRecord row) => new()
        {
            Played = Int(row.Get("LeagueGamesPlayed")) ?? 0,
            Won = Int(row.Get("LeagueGamesWon")) ?? 0,
            Drawn = Int(row.Get("LeagueGamesDrawn")) ?? 0,
            Lost = Int(row.Get("LeagueGamesLost")) ?? 0,
            GoalsFor = Int(row.Get("LeagueGoalsFor")) ?? 0,
            GoalsAgainst = Int(row.Get("LeagueGoalsAgainst")) ?? 0,
        };

        // Stages from both table sources: the division's current stages, and the stages of
        // the season (read through the division object, one level deeper).
        internal static IEnumerable<GameRecord> TableStages(GameRecord r)
        {
            var seasonStages = Nested(r, SeasonSpec.AllStages, SeasonSpec.AllStages);
            return r.Items(SeasonSpec.Stages).Concat(seasonStages).Concat(SubStages(seasonStages));
        }

        private static List<GameRecord> SubStages(List<GameRecord> stages)
        {
            var result = new List<GameRecord>();
            foreach (var stage in stages) result.AddRange(stage.Items(SeasonSpec.StageChildren));
            return result;
        }

        // Diagnostic: how many stages and rows each table source returned.
        private static string Describe(GameRecord r)
        {
            string One(string name, List<GameRecord> stages) =>
                name + ": " + stages.Count + " stages [" +
                string.Join(", ", stages.Select(s => s.Items(SeasonSpec.LeagueTable).Count + " rows")) + "]";
            var seasonStages = Nested(r, SeasonSpec.AllStages, SeasonSpec.AllStages);
            return One("current stages", r.Items(SeasonSpec.Stages)) + "; "
                   + One("season stages", seasonStages) + "; "
                   + One("sub-stages", SubStages(seasonStages));
        }

        /// <summary>
        /// The table zone named by a club's league fate, in English, Korean or Turkish game text;
        /// null when the fate says nothing recognisable (mid-table, or not readable).
        /// </summary>
        public static string LeagueZone(params string[] fates)
        {
            foreach (var fate in fates)
            {
                if (string.IsNullOrWhiteSpace(fate)) continue;
                // zone-fate-v1 (jacob 12-22 KST FM table: 상태 C · UCL · UEL · UECL · R): FM's own short status marks, read as whole words.
                switch (fate.Trim().Trim('(', ')', '[', ']', '.').ToUpperInvariant())
                {
                    case "C": case "CH": case "W": return "champion";
                    case "UCL": case "CL": return "europe";
                    case "UEL": case "EL": return "europe2";
                    case "UECL": case "ECL": case "UCONF": return "europe3";
                    case "R": case "REL": return "down";
                    case "P": case "PRO": case "PROM": return "up";
                    case "PO": case "PLO": return "playoff";
                }
                var text = fate.ToLowerInvariant();
                bool Has(params string[] words) => words.Any(word => text.Contains(word));
                if (Has("relegat", "강등", "düş")) return "down";
                if (Has("play-off", "playoff", "play off", "플레이오프")) return "playoff";
                if (Has("conference league", "컨퍼런스", "konferans")) return "europe3";
                if (Has("europa league", "유로파", "avrupa ligi")) return "europe2";
                if (Has("champions league", "europa", "conference", "europe", "continental", "libertadores", "asia",
                        "챔피언스", "대륙", "유럽", "avrupa", "şampiyonlar ligi")) return "europe";
                if (Has("champion", "winner", "우승", "şampiyon")) return "champion";
                if (Has("promot", "승격", "yüksel")) return "up";
            }
            return null;
        }

        private static int? Positive(int? n) => n is > 0 ? n : null;
        private static double? Positive(double? n) => n is > 0 ? n : null;

        // 5.23.x hotfix (GitHub #147): a player's weekly wage. Some PCs hand it over as text with group separators
        // ("12,500") or a decimal comma ("1234,5"), which the plain number read turned into "-" for every player.
        internal static double? Wage(GameRecord p) => Wage(p, out _);

        // wage-scale-v2 (GitHub #230/#147, PC check 5.25.15): a wage given as text is FM's display money. "1.2억 원" used to
        // read as 1.2 (the 억 was dropped, 2,205원 on screen); now the units count and the amount is marked as display money.
        internal static double? Wage(GameRecord p, out bool shown)
        {
            shown = false;
            var raw = p.Get("FullContract.Wage");
            var n = Positive(Number(raw));
            if (n != null) return n;
            n = Positive(ShownMoney(raw)); if (n != null) { shown = true; return PerWeek(n, raw); }
            var value = p.Get("FullContract.Wage.PropertyValue");
            n = Positive(Number(value));
            if (n != null) return n;
            n = Positive(ShownMoney(value)); if (n != null) { shown = true; return PerWeek(n, value); }
            // 5.24.1 (#147, Birmingham on FM 27.1.1): the wage came as a small record (SI.Bindable.DynamicReference) whose
            // fields the reader copies in as "FullContract.Wage.<Field>"; take the one that names an amount.
            foreach (var kv in p.Values)
            {
                if (!kv.Key.StartsWith(WagePrefix, StringComparison.Ordinal)) continue;
                var field = kv.Key.Substring(WagePrefix.Length);
                if (field.IndexOf('.') >= 0 || !WageField(field)) continue;
                n = Positive(Number(kv.Value));
                if (n != null) return n;
                n = Positive(ShownMoney(kv.Value)); if (n != null) { shown = true; return PerWeek(n, kv.Value); }
            }
            return null;
        }

        // wage-week-v1 (GitHub #241): a save that shows wages per year hands over "156억 p/a"-style text; the dashboard's
        // wage is per week, so a yearly amount is divided by 52.
        private static readonly System.Text.RegularExpressions.Regex AnnualWord = new System.Text.RegularExpressions.Regex(
            @"연|년|p\.?\s*/?\s*a\b|/\s*y(ea)?r|per\s*year|a\s*year|annum|yearly|annual", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        internal static double? PerWeek(double? n, string raw) => n is double v && raw != null && AnnualWord.IsMatch(raw) ? v / 52 : n;

        /// <summary>An amount written the way the game shows money: "1.2억 원", "124.05만 원", "£1.9K", "€6,400 p/w".
        /// Korean units (억 만 천) and K/M/B count; null when there is no number.</summary>
        public static double? ShownMoney(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;
            var s = raw.Replace(" ", "").Replace("\u00a0", "");
            if (s.IndexOfAny(new[] { '억', '만', '천' }) >= 0)
            {
                double total = 0; bool any = false;
                foreach (System.Text.RegularExpressions.Match m in System.Text.RegularExpressions.Regex.Matches(s, @"([0-9][0-9.,]*)([억만천])"))
                {
                    var part = LooseNumber(m.Groups[1].Value); if (part == null) continue;
                    total += part.Value * (m.Groups[2].Value == "억" ? 1e8 : m.Groups[2].Value == "만" ? 1e4 : 1e3); any = true;
                }
                var rest = System.Text.RegularExpressions.Regex.Replace(s, @"[0-9][0-9.,]*[억만천]", "");
                var tail = System.Text.RegularExpressions.Regex.Match(rest, @"[0-9][0-9.,]*");
                if (any && tail.Success && LooseNumber(tail.Value) is double t) total += t;
                return any && total > 0 ? total : null;
            }
            var k = System.Text.RegularExpressions.Regex.Match(s, @"([0-9][0-9.,]*)([KkMmBb])(?![a-z])");
            if (k.Success && LooseNumber(k.Groups[1].Value) is double v)
                return v * (char.ToLowerInvariant(k.Groups[2].Value[0]) == 'k' ? 1e3 : char.ToLowerInvariant(k.Groups[2].Value[0]) == 'm' ? 1e6 : 1e9);
            return LooseNumber(raw);
        }

        private const string WagePrefix = "FullContract.Wage.";
        private static bool WageField(string f) =>
            f.IndexOf("Value", StringComparison.OrdinalIgnoreCase) >= 0 || f.IndexOf("Amount", StringComparison.OrdinalIgnoreCase) >= 0
            || f.IndexOf("Wage", StringComparison.OrdinalIgnoreCase) >= 0 || f.IndexOf("Weekly", StringComparison.OrdinalIgnoreCase) >= 0;

        internal static double? LooseNumber(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;
            var s = new string(raw.Where(c => char.IsDigit(c) || c == '.' || c == ',').ToArray());
            if (s.Length == 0 || !char.IsDigit(s[0])) return null;
            if (System.Text.RegularExpressions.Regex.IsMatch(s, @"^\d{1,3}(,\d{3})+(\.\d+)?$")) s = s.Replace(",", "");
            else if (System.Text.RegularExpressions.Regex.IsMatch(s, @"^\d{1,3}(\.\d{3})+(,\d+)?$")) s = s.Replace(".", "").Replace(',', '.');
            else if (System.Text.RegularExpressions.Regex.IsMatch(s, @"^\d+,\d{1,2}$")) s = s.Replace(',', '.');
            return Number(s);
        }

        // starts-ref-v1 (GitHub #144/#207): FM never declared "ClubStartsThisSeason" (checked in the 27.1 and 27.2 property
        // lists), so 선발 always fell back to the lineups Yagobi saw and came out far too low. A person declares
        // StartingAppearances and SubAppearances (small records); their count is taken only when it adds up with this
        // season's club appearances (starts + sub = apps), so a career or other-competition count is never used.
        internal static int? FmStarts(GameRecord p)
        {
            var old = Int(p.Get("ClubStartsThisSeason.PropertyValue")) ?? Int(p.Get("ClubStartsThisSeason"));
            if (old != null) return old;
            var apps = Int(p.Get("ClubAppearancesThisSeason"));
            var start = RefCount(p, "StartingAppearances");
            if (apps == null || start == null || start < 0 || start > apps) return null;
            var sub = RefCount(p, "SubAppearances");
            if (sub != null) return start + sub == apps ? start : null;
            return null;
        }

        /// <summary>A count that the game gives as a plain number or as a small record: the record's own value, else
        /// its one field named like a value or count, else its only whole-number field.</summary>
        internal static int? RefCount(GameRecord p, string name)
        {
            var direct = Int(p.Get(name + ".PropertyValue")) ?? Int(p.Get(name));
            if (direct != null) return direct;
            string prefix = name + ".";
            var fields = p.Values.Where(kv => kv.Key.StartsWith(prefix, StringComparison.Ordinal) && kv.Key.IndexOf('.', prefix.Length) < 0)
                .Select(kv => (Field: kv.Key.Substring(prefix.Length), N: Int(kv.Value))).Where(x => x.N != null).ToList();
            var named = fields.Where(x => x.Field.IndexOf("Value", StringComparison.OrdinalIgnoreCase) >= 0 || x.Field.IndexOf("Count", StringComparison.OrdinalIgnoreCase) >= 0
                || x.Field.IndexOf("Total", StringComparison.OrdinalIgnoreCase) >= 0 || x.Field.IndexOf("Number", StringComparison.OrdinalIgnoreCase) >= 0).ToList();
            if (named.Count == 1) return named[0].N;
            return fields.Count == 1 ? fields[0].N : null;
        }

        private static bool _wageWarned;
        private static bool _startsWarned;

        // GitHub #144: say once when FM's own starts count is missing for most players, so a report shows whether the
        // squad's 선발 comes from FM or from the match lineups Yagobi could read (which can miss matches).
        private static void StartsCheck(GameRecord r, SeasonData data, Action<string> warn)
        {
            if (_startsWarned || warn == null) return;
            var played = data.Players.Where(p => p.Appearances > 0).ToList();
            if (played.Count < 5) return;
            int missing = played.Count(p => p.Starts == null);
            int short_ = played.Count(p => p.Starts == null && p.LineupStarts < p.Appearances);
            if (missing * 2 < played.Count) return;
            _startsWarned = true;
            var sample = r.Items(SeasonSpec.Players).Select(x => string.Join(" ", x.Values.Where(kv => kv.Key.StartsWith("StartingAppearances", StringComparison.Ordinal) || kv.Key.StartsWith("SubAppearances", StringComparison.Ordinal)).Take(8).Select(kv => kv.Key + "=" + kv.Value))).FirstOrDefault(x => x.Length > 0);   // starts-ref-v1: what FM gave instead
            warn("Starts: FM count missing for " + missing + "/" + played.Count + " players (raw " + (sample == null ? "(none)" : "'" + (sample.Length > 40 ? sample.Substring(0, 40) : sample) + "'")
                + "); using match lineups (" + (data.MatchLineup?.MatchesWithLineup ?? 0) + " matches read, " + short_ + " players below their appearances)");
        }

        private static string _lgFallWarned;

        // lg-fallback-v1 (일레븐폼 2.2.2x fixed "promoted season: league games shown as a cup"; checked here 12-13): every league test
        // below is `competition == data.Division`. If FM still names the old division while the fixture list already holds the new
        // season (or the two names differ), no fixture matches and every league game would count as a cup game. Only then, the one
        // competition that looks like a league (10+ of our non-friendly fixtures, no stage names, each opponent at most 4 times,
        // 6+ opponents) is used as the league. A normal season never reaches this: the division has fixtures.
        internal static string LeagueFromFixtures(IEnumerable<(string comp, bool friendly, string stage, string home, string away)> list, string club, string division)
        {
            var ours = list.Where(x => x.comp != null && !x.friendly && (x.home == club || x.away == club)).ToList();
            if (ours.Count == 0 || (division != null && ours.Any(x => x.comp == division))) return null;
            var cands = ours.GroupBy(x => x.comp).Select(g => new
            {
                Name = g.Key, N = g.Count(), Staged = g.Count(x => x.stage != null),
                Opp = g.GroupBy(x => x.home == club ? x.away : x.home).Select(o => o.Count()).ToList(),
            }).Where(c => c.N >= 10 && c.Staged == 0 && c.Opp.Count >= 6 && c.Opp.Max() <= 4).OrderByDescending(c => c.N).ToList();
            if (cands.Count == 0 || (cands.Count > 1 && cands[1].N * 2 > cands[0].N)) return null;   // two look-alikes: don't guess
            return cands[0].Name;
        }

        internal static void BuildMatches(GameRecord r, SeasonData data)
        {
            var fixtures = Nested(r, SeasonSpec.Fixtures, SeasonSpec.Fixtures);
            if (fixtures.Count == 0) throw new InvalidOperationException("fixture list empty");
            data.DivisionRead = null;
            var lg = LeagueFromFixtures(fixtures.Select(f => { string c = Text(f.Get("Competition.Name")); return (c, Bool(f.Get("Competition.IsFriendly")), StageText(f.Get("StageName"), c), Text(f.Get("HomeTeam.Name")), Text(f.Get("AwayTeam.Name"))); }), data.Club, data.Division);
            if (lg != null) { data.DivisionRead = data.Division ?? ""; data.Division = lg; }

            foreach (var f in fixtures)
            {
                string competition = Text(f.Get("Competition.Name"));
                if (!Bool(f.Get("Competition.IsFriendly")))
                    AddCompetitionId(data, competition, f.Get("Competition" + AwardHistory.CompetitionId));
                // Club ids of both sides (crests for the dashboard's table and match cards; the
                // league table's own Team.DatabaseId is not always answered).
                foreach (var side in new[] { "HomeTeam", "AwayTeam" })
                    if (Text(f.Get(side + ".Name")) is string sideName && TrophyPack.DatabaseId(f.Get(side + ".Club.UniqueId")) is uint sideId)
                        data.TeamIds.TryAdd(sideName, sideId);
                // The league's play-offs carry the league's name; only the fixture's flag tells
                // them apart. Play-off rounds of other competitions stay ordinary cup matches.
                bool leagueName = competition != null && competition == data.Division;
                bool playOff = leagueName && Bool(f.Get("IsPlayOffs"));
                bool league = leagueName && !playOff;
                // A match still being played already carries its running score: it is not a result yet.
                bool live = Bool(f.Get("IsLiveMatch"));
                bool played = Bool(f.Get("HasResult")) && !live;
                if (live) continue;
                if (!played)
                {
                    string nextHome = Text(f.Get("HomeTeam.Name")), nextAway = Text(f.Get("AwayTeam.Name"));
                    // fri-next-v1 (브라이튼 테스트 7/24: 매치센터 '다음 경기' skipped the MVV friendly): the earliest friendly is kept on its own
                    if (Bool(f.Get("Competition.IsFriendly")) && (nextHome == data.Club || nextAway == data.Club) && Date(f.Get("FixtureDate")) is DateTime fd
                        && (data.NextFriendly == null || data.NextFriendly.Date == null || fd < data.NextFriendly.Date))
                        data.NextFriendly = new MatchResult { Date = fd, Competition = competition, Home = nextHome == data.Club, Opponent = nextHome == data.Club ? nextAway : nextHome, Friendly = true };
                    if (Bool(f.Get("Competition.IsFriendly")) && (nextHome == data.Club || nextAway == data.Club) && Date(f.Get("FixtureDate")) is DateTime fd2 && data.UpcomingFriendlies.Count < 12)
                        data.UpcomingFriendlies.Add(new MatchResult { Date = fd2, Competition = competition, Home = nextHome == data.Club, Opponent = nextHome == data.Club ? nextAway : nextHome, Friendly = true });
                    if (!Bool(f.Get("Competition.IsFriendly")) && (nextHome == data.Club || nextAway == data.Club) && data.Upcoming.Count < 60)
                        data.Upcoming.Add(new MatchResult
                        {
                            Date = Date(f.Get("FixtureDate")), Competition = competition, League = league, PlayOff = playOff,
                            Home = nextHome == data.Club, Opponent = nextHome == data.Club ? nextAway : nextHome,
                            Stage = StageText(f.Get("StageName"), competition),
                            SecondLeg = Bool(f.Get("IsSecondLeg")),   // cup-agg-v1: in-match aggregate line
                        });
                    if (league) data.LeagueFixturesRemaining++;
                    else if (playOff) data.PlayOffFixturesRemaining++;
                    else if (SeasonEnd.IsCompetitiveCup(data.Division, competition, f.Get("Competition.IsFriendly")))
                        data.CupFixturesRemaining++;
                    continue;
                }

                string home = Text(f.Get("HomeTeam.Name")), away = Text(f.Get("AwayTeam.Name"));
                int? homeGoals = Int(f.Get("HomeScore")), awayGoals = Int(f.Get("AwayScore"));
                if (home == null || away == null || homeGoals == null || awayGoals == null) continue;
                bool isHome = home == data.Club;
                if (!isHome && away != data.Club) continue;

                // Level on goals but with a winner: decided on penalties.
                bool level = homeGoals == awayGoals;
                bool won = Bool(f.Get(isHome ? "HomeTeamWon" : "AwayTeamWon"));
                bool lost = Bool(f.Get(isHome ? "AwayTeamWon" : "HomeTeamWon"));

                data.Matches.Add(new MatchResult
                {
                    Date = Date(f.Get("FixtureDate")),
                    Competition = competition,
                    Opponent = isHome ? away : home,
                    Home = isHome,
                    League = league,
                    PlayOff = playOff,
                    PenaltyWin = level && won && !lost,
                    PenaltyLoss = level && lost && !won,
                    Friendly = Bool(f.Get("Competition.IsFriendly")),
                    GoalsFor = isHome ? homeGoals.Value : awayGoals.Value,
                    GoalsAgainst = isHome ? awayGoals.Value : homeGoals.Value,
                    Score = Text(f.Get("Result")) ?? $"{homeGoals}-{awayGoals}",
                    Stage = StageText(f.Get("StageName"), competition),
                    SecondLeg = Bool(f.Get("IsSecondLeg")),
                    AggregateFor = Int(f.Get(isHome ? "AggregateHomeScore" : "AggregateAwayScore")),
                    AggregateAgainst = Int(f.Get(isHome ? "AggregateAwayScore" : "AggregateHomeScore")),
                    Attendance = Positive(Int(f.Get("Attendance"))),
                    Potm = Text(f.Get("PlayerOfTheMatch.Name")),   // fj-mom-recap-v1
                });
            }

            data.Matches = data.Matches.OrderBy(m => m.Date ?? DateTime.MaxValue).ToList();
            var competitive = data.Matches.Where(m => !m.Friendly).ToList();
            data.BiggestWin = competitive.Where(m => m.Outcome == 'W')
                .OrderByDescending(m => m.GoalsFor - m.GoalsAgainst).ThenByDescending(m => m.GoalsFor).FirstOrDefault();
            data.HeaviestDefeat = competitive.Where(m => m.Outcome == 'L')
                .OrderByDescending(m => m.GoalsAgainst - m.GoalsFor).ThenByDescending(m => m.GoalsAgainst).FirstOrDefault();

            var leagueMatches = data.Matches.Where(m => m.League).ToList();
            data.Home = Tally(leagueMatches.Where(m => m.Home));
            data.Away = Tally(leagueMatches.Where(m => !m.Home));
            data.LongestWinningRun = LongestRun(leagueMatches, m => m.Outcome == 'W');
            data.LongestUnbeatenRun = LongestRun(leagueMatches, m => m.Outcome != 'L');
            data.SeasonComplete = leagueMatches.Count > 0 && data.LeagueFixturesRemaining == 0
                                  && data.PlayOffFixturesRemaining == 0 && data.CupFixturesRemaining == 0 && !data.FixturesUnread;

            // Cups, and the league's play-offs as a line of their own.
            foreach (var group in data.Matches.Where(m => !m.League && !m.Friendly && m.Competition != null)
                         .GroupBy(m => (m.Competition, m.PlayOff)))
            {
                var last = group.Last();
                data.Cups.Add(new CupRun
                {
                    Competition = group.Key.Competition,
                    PlayOff = group.Key.PlayOff,
                    Played = group.Count(),
                    Won = group.Count(m => m.Outcome == 'W'),
                    Drawn = group.Count(m => m.Outcome == 'D'),
                    Lost = group.Count(m => m.Outcome == 'L'),
                    LastMatch = last,
                    NextMatch = data.Upcoming.Where(u => u.Competition == group.Key.Competition && u.PlayOff == group.Key.PlayOff)
                        .OrderBy(u => u.Date ?? DateTime.MaxValue).FirstOrDefault(),
                });
            }
        }

        /// <summary>The fixture's stage name, or null when the game gave nothing usable (an empty
        /// value, an object name instead of text, or just the competition's own name).</summary>
        private static string StageText(string value, string competition)
        {
            string text = Text(value)?.Trim();
            if (string.IsNullOrEmpty(text) || text.Length > 40 || text.StartsWith("#", StringComparison.Ordinal)
                || text.Contains("Reference") || text.Contains("FM.UI") || text.Contains("Il2Cpp")) return null;
            if (competition != null && string.Equals(text, competition, StringComparison.OrdinalIgnoreCase)) return null;
            return text;
        }

        private static LeagueRecord Tally(IEnumerable<MatchResult> matches)
        {
            var record = new LeagueRecord();
            foreach (var m in matches)
            {
                record.Played++;
                record.GoalsFor += m.GoalsFor;
                record.GoalsAgainst += m.GoalsAgainst;
                if (m.Outcome == 'W') record.Won++;
                else if (m.Outcome == 'D') record.Drawn++;
                else record.Lost++;
            }
            return record;
        }

        public static int LongestRun(IEnumerable<MatchResult> matches, Func<MatchResult, bool> counts)
        {
            int best = 0, current = 0;
            foreach (var m in matches)
            {
                current = counts(m) ? current + 1 : 0;
                if (current > best) best = current;
            }
            return best;
        }

        private static void BuildObjectives(GameRecord r, SeasonData data)
        {
            foreach (var o in Nested(r, SeasonSpec.Objectives, SeasonSpec.Objectives))
            {
                var objective = new Objective
                {
                    Name = Text(o.Get("VisionObjectiveName")),
                    Competition = Text(o.Get("Competition.Name")),
                    Season = Text(o.Get("VisionObjectiveYearString")),
                    BoardView = Text(o.Get("VisionObjectivePerformance")),
                };
                // Category 1 = competition targets: the board's expectations for the season.
                if (objective.Name == null || Int(o.Get("VisionObjectiveCategory")) != 1) continue;
                if (string.IsNullOrEmpty(objective.BoardView)) continue; // future seasons have no verdict yet
                data.Objectives.Add(objective);
            }
            foreach (var cup in data.Cups.Where(c => !c.PlayOff)) // the league's objective is not about the play-offs
                cup.BoardView = data.Objectives.FirstOrDefault(o => o.Competition == cup.Competition)?.BoardView;
            if (data.Objectives.Count == 0) throw new InvalidOperationException("no competition objectives");
        }

        /// <summary>The v5.0 player values: position, role, height, scouting notes, home-grown status, loan and morale.</summary>

        /// <summary>A shown percentage ("92%", 92, 0.92 or the game's 0-10000 scale) as 0-100; null when unreadable.</summary>
        internal static int? Percent(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;
            var m = System.Text.RegularExpressions.Regex.Match(raw, @"-?\d+(?:[.,]\d+)?");
            if (!m.Success) return null;
            if (!double.TryParse(m.Value.Replace(',', '.'), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var v)) return null;
            if (raw.IndexOf('%') < 0)
            {
                if (v > 100) v /= 100.0;
                else if (v > 0 && v <= 1 && m.Value.IndexOfAny(new[] { '.', ',' }) >= 0) v *= 100.0;
            }
            if (v < 0 || v > 100) return null;
            return (int)Math.Round(v);
        }
        /// <summary>v5.2/v5.19: a list of other clubs' players for the scouting desk (shortlist, search list, scouting centre).
        /// The first key that gives any player wins; names are unique within the list.</summary>
        private static void ReadScoutList(GameRecord r, List<PlayerSeason> into, int max, params string[] keys)
        {
            foreach (var key in keys)
            {
                if (into.Count > 0) break;
                ReadScoutItems(r.Items(key), into, max);
            }
        }
        /// <summary>v5.20 AI 영입 추천: the deep read of FM's player search (see SeasonSpec.BuildScoutDeep).
        /// total = how many rows FM says its search found (0 when the game does not say).</summary>
        public static List<PlayerSeason> ReadDeep(GameRecord r, int max, out int total)
        {
            var into = new List<PlayerSeason>();
            total = 0;
            foreach (var root in r.Items(SeasonSpec.DeepRoot))
            {
                foreach (var key in new[] { "Manager.HumanPersonSearch.PersonListCount", "Manager.HumanPersonSearch.PersonCount" })
                    if (total == 0 && int.TryParse(root.Get(key), out int t) && t > 0) total = t;
                ReadScoutItems(root.Items(SeasonSpec.DeepList), into, max);
            }
            return into;
        }
        /// <summary>world-v1 🌍: the leagues listed by <see cref="SeasonSpec.BuildWorldComps"/>, ours first, then our country's
        /// (FM's order: top division first), then the continent's by reputation (at most <see cref="ScoutWorld.MaxAbroad"/>).</summary>
        public static List<ScoutWorld.Comp> ReadWorldComps(GameRecord r, out int ownRep, out long? ownClubId)
        {
            var comps = new List<ScoutWorld.Comp>();
            ownRep = Int(r.Get(SeasonSpec.Division + ".Reputation")) ?? 0;
            ownClubId = TrophyPack.DatabaseId(r.Get(SeasonSpec.Club + ".UniqueId"));
            string ownName = Text(r.Get(SeasonSpec.Division + ".Name"));
            string ownNation = null;
            comps.Add(new ScoutWorld.Comp { kind = "mine", name = ownName ?? "?", rep = ownRep });
            var seen = new HashSet<string>(StringComparer.Ordinal);   // nation + name: several countries have a "Premier League"
            foreach (var (nationKey, listKey, g) in new[] { (SeasonSpec.WorldOwnNation, SeasonSpec.WorldOwnList, 1), (SeasonSpec.WorldOwnNation2, SeasonSpec.WorldOwnList2, 0) })
            {
                var nation = r.Items(nationKey).FirstOrDefault();
                if (nation == null) continue;
                ownNation ??= Text(nation.Get("Name"));
                if (seen.Count == 0) seen.Add((ownNation ?? "") + "|" + (ownName ?? ""));
                var list = nation.Items(listKey);
                if (list.Count == 0) continue;
                for (int i = 0; i < list.Count; i++)
                {
                    var name = Text(list[i].Get("Name"));
                    if (name == null || !seen.Add((Text(list[i].Get("Nation.Name")) ?? ownNation ?? "") + "|" + name)) continue;
                    comps.Add(new ScoutWorld.Comp { kind = "own", a = i, g = g, name = name, nation = Text(list[i].Get("Nation.Name")) ?? ownNation, rep = Int(list[i].Get("Reputation")) ?? 0 });
                }
                break; // the first form that answered is the one the chunks use
            }
            comps[0].nation = ownNation;
            var abroad = new List<ScoutWorld.Comp>();
            var cont = r.Items(SeasonSpec.WorldCont).FirstOrDefault();
            if (cont != null)
            {
                var nations = cont.Items(SeasonSpec.WorldNations);
                for (int n = 0; n < nations.Count; n++)
                {
                    string nn = Text(nations[n].Get("Name"));
                    if (nn != null && nn == ownNation) continue;
                    var lgs = nations[n].Items(SeasonSpec.WorldLeagues);
                    for (int j = 0; j < lgs.Count; j++)
                    {
                        var name = Text(lgs[j].Get("Name"));
                        if (name == null || seen.Contains((Text(lgs[j].Get("Nation.Name")) ?? nn ?? "") + "|" + name)) continue;
                        abroad.Add(new ScoutWorld.Comp { kind = "cont", a = n, b = j, g = 1, name = name, nation = Text(lgs[j].Get("Nation.Name")) ?? nn, rep = Int(lgs[j].Get("Reputation")) ?? 0 });
                    }
                }
            }
            foreach (var c in abroad.OrderByDescending(c => c.rep).Take(ScoutWorld.MaxAbroad)) { if (seen.Add((c.nation ?? "") + "|" + c.name)) comps.Add(c); }
            return comps;
        }

        /// <summary>world-v1 🌍: one chunk (see <see cref="SeasonSpec.BuildWorldChunk"/>): its players, how many teams the league has
        /// (-1 when the game does not say), and how many teams this chunk read.</summary>
        public static List<PlayerSeason> ReadWorldChunk(GameRecord r, bool table, out int teamsInLeague, out int teamsRead, out string compName)
        {
            var into = new List<PlayerSeason>();
            teamsInLeague = -1; teamsRead = 0; compName = null;
            GameRecord comp = r.Items(SeasonSpec.WorldComp).FirstOrDefault();
            if (comp == null)
                foreach (var holder in r.Items(SeasonSpec.WorldOwnNation).Concat(r.Items(SeasonSpec.WorldCont).SelectMany(c => c.Items(SeasonSpec.WorldNations))))
                    if ((comp = holder.Items(SeasonSpec.WorldComp).FirstOrDefault()) != null) break;
            if (comp == null) return into;
            compName = Text(comp.Get("Name"));
            IEnumerable<GameRecord> teams;
            GameRecord counter;
            if (table)
            {
                counter = comp.Items(SeasonSpec.WorldStages).FirstOrDefault();
                teams = counter == null ? Enumerable.Empty<GameRecord>() : counter.Items(SeasonSpec.WorldTeams).SelectMany(row => row.Items(SeasonSpec.WorldTableTeam));
            }
            else { counter = comp; teams = comp.Items(SeasonSpec.WorldTeams); }
            if (counter != null && Int(counter.Get("#n:" + SeasonSpec.WorldTeams)) is int n) teamsInLeague = n;
            foreach (var t in teams)
            {
                teamsRead++;
                ReadScoutItems(t.Items(SeasonSpec.WorldPlayers), into, 100000, byId: true);
            }
            return into;
        }

        /// <summary>v5.19.1: one list of player records into the pool (names unique, at most max).</summary>
        private static bool _shortlistWarned;
        private static void ReadScoutItems(IEnumerable<GameRecord> items, List<PlayerSeason> into, int max, bool focus = false, bool byId = false)
        {
            {
                foreach (var p in items)
                {
                    var name = Text(p.Get("Name"));
                    if (name == null) continue;
                    // world-v1: across a whole league two men can share a name, so the world walk tells players apart by id.
                    long? pid = byId ? MatchLineups.ReadPersonId(p.Get(MatchLineups.PersonId)) : null;
                    var known = byId ? (pid == null ? null : into.FirstOrDefault(x => x.PersonId == pid)) : into.FirstOrDefault(x => x.Name == name);
                    if (known != null) { if (focus) known.Focus = true; continue; }
                    if (into.Count >= max) continue;
                    var player = new PlayerSeason
                    {
                        Name = name,
                        PersonId = MatchLineups.ReadPersonId(p.Get(MatchLineups.PersonId)),
                        Age = Int(p.Get("Age")) ?? 0,
                        BestPosition = Text(p.Get("BestPositionShortString")),
                        BestRole = Text(p.Get("BestRole")),
                        ClubName = Text(p.Get("Club.Name")),
                        ClubId = TrophyPack.DatabaseId(p.Get("Club.UniqueId")),
                        NationName = Text(p.Get("Nation.Name")),
                        Attributes = PlayerAttributes.Read(attribute => p.Get("Attribute" + attribute + ".PropertyValue"), out var ranges),
                        AttrRange = ranges,
                    };
                    // v5.12: season numbers, contract and division for the scouting desk (each optional).
                    try
                    {
                        player.Appearances = Int(p.Get("ClubAppearancesThisSeason")) ?? 0;
                        player.Starts = FmStarts(p);
                        player.Goals = Int(p.Get("ClubGoalsThisSeason")) ?? 0;
                        player.Assists = Int(p.Get("ClubAssistsThisSeason")) ?? 0;
                        player.AverageRating = Math.Round(Number(p.Get("ClubAverageRatingThisSeason")) ?? 0, 2);
                        player.Minutes = Int(p.Get("Minutes.PropertyValue")) ?? Int(p.Get("Minutes")) ?? 0;
                        player.ContractEnd = Date(p.Get("FullContract.EndDate"));
                        player.WeeklyWage = Wage(p, out var shownWage); player.WageShown = shownWage;
                        player.DivisionName = Text(p.Get("Club.Division.Name"));
                    }
                    catch (Exception) { /* optional */ }
                    ReadYouthFields(p, player);
                    if (HiddenValues.AbilityMode >= 1) // capa-scout-v1: the person's own opt-in only
                    {
                        player.Ca = HiddenValues.ReadAbility(p.Get, false);
                        if (HiddenValues.AbilityMode >= 2) player.Pa = HiddenValues.ReadAbility(p.Get, true);
                    }
                    if (byId) player.ValueSort = Number(p.Get("TransferValueRange.TransferValueRangeMaxValue")) is double mv && mv > 0 ? mv : null;
                    if (byId)
                        try
                        {
                            if (Text(p.Get("IsShortlisted")) is string isl) player.Shortlisted = isl == "1" || isl.Equals("true", StringComparison.OrdinalIgnoreCase);
                            foreach (var (prop, key) in SeasonSpec.WorldStats)
                                if (Number(p.Get(prop + ".PropertyValue")) is double sv && !double.IsNaN(sv)) (player.WorldStats ??= new Dictionary<string, double>())[key] = Math.Round(sv, 2);
                        }
                        catch (Exception) { /* optional */ }
                    try
                    {
                        player.ScoutLine = Text(p.Get("ShortScoutRecommendation"));
                        player.BeingScouted = Text(p.Get("IsBeingScouted")) is string bs ? bs == "1" || bs.Equals("true", StringComparison.OrdinalIgnoreCase) : (bool?)null;
                    }
                    catch (Exception) { /* optional */ }
                    try
                    {
                        player.Injured = Text(p.Get("IsInjured")) is string inj ? inj == "1" || inj.Equals("true", StringComparison.OrdinalIgnoreCase) : (bool?)null;
                        if (player.Injured == true) { player.InjuryText = Text(p.Get("CurrentInjury.InjuryDescription")); player.InjuryDays = Int(p.Get("CurrentInjury.InjuryReturnDays")); }
                    }
                    catch (Exception) { /* optional */ }
                    try
                    {
                        if (focus)
                            foreach (var k in SeasonSpec.ScoutStarValues)
                                if (Text(p.Get(k)) is string sv && sv.Length > 0 && sv.Length < 80) (player.ScoutStars ??= new Dictionary<string, string>())[k.Replace("PlayerReportForContextTeam.", "")] = sv;
                    }
                    catch (Exception) { /* optional */ }
                    player.Focus = focus;
                    into.Add(player);
                }
            }
        }
        private static void ReadYouthFields(GameRecord p, PlayerSeason player)
        {
            try
            {
                player.BestPosition = Text(p.Get("BestPositionShortString"));
                player.BestRole = Text(p.Get("BestRole"));
                player.Height = Text(p.Get("Height"));
                player.ScoutBest = Text(p.Get("ScoutedStrongestArea"));
                player.ScoutWorst = Text(p.Get("ScoutedWeakestArea"));
                player.HomeGrown = Text(p.Get("HomeGrownStatusText"));
                player.Morale = Text(p.Get("Morale"));
                try
                {
                    player.Positions = Text(p.Get("NaturalPositionShortString"));
                    player.Positions2 = Text(p.Get("SecondaryPositionString"));
                    player.Foot = Text(p.Get("Footedness.PreferredFootString"));
                    player.FootL = Text(p.Get("Footedness.LeftFootednessString"));
                    player.FootR = Text(p.Get("Footedness.RightFootednessString"));
                }
                catch (Exception) { /* optional */ }
                player.Condition = Percent(p.Get("ConditionString")) ?? Percent(p.Get("Condition"));
                player.Sharpness = Percent(p.Get("MatchSharpnessString")) ?? Percent(p.Get("MatchSharpness")) ?? Percent(p.Get("Sharpness")) ?? Percent(p.Get("MatchFitness"));
                player.IntDebut = Date(p.Get("InternationalDebutDate"));
                player.IntCaps = Text(p.Get("InternationalCapsAndGoalsString"));
                player.IntApps = Int(p.Get("InternationalAppearancesThisSeason"));
                player.ValueMin = Text(p.Get("ScoutedMinValue"));
                player.ValueMax = Text(p.Get("ScoutedMaxValue"));
                if (player.ValueMin == null && player.ValueMax == null && Text(p.Get("TransferValueRange.TransferValueRangeString")) is string range)
                {
                    // v5.20: "£1.2M - £3.5M" (or one amount) as FM's player search shows it.
                    var parts = range.Split(new[] { " - ", " – ", "~", " to " }, StringSplitOptions.RemoveEmptyEntries);
                    if (parts.Length > 0) { player.ValueMin = parts[0].Trim(); player.ValueMax = parts[parts.Length - 1].Trim(); }
                }
                player.NationName ??= Text(p.Get("Nation.Name"));
                player.LoanClubName = Text(p.Get("LoanClub.Name"));
                player.LoanApps = Int(p.Get("LoanAppearances"));
                player.LoanGoals = Int(p.Get("LoanGoals"));
                player.LoanAssists = Int(p.Get("LoanAssists"));
                player.LoanRating = Number(p.Get("LoanAverageRating")) is double rating && rating > 0 ? Math.Round(rating, 2) : (double?)null;
            }
            catch (Exception) { /* optional */ }
        }

        /// <summary>Youth teams, intake preview, promises, dressing-room issues and the crowd (v5.0; each part optional).</summary>
        private static void BuildYouthAndRoom(GameRecord r, SeasonData data, Action<string> warn = null)
        {
            data.YouthIntakeDays = Int(r.Get(SeasonSpec.Club + ".DaysUntilYouthIntake"));
            data.YouthCandidates = Int(r.Get(SeasonSpec.Club + ".AllFirstTeamYouthCandidatesCount"));
            data.YouthPreviewValid = Bool(r.Get(SeasonSpec.Club + ".YouthCandidatesPreview.IsValid"));
            data.YouthPreviewTitle = Text(r.Get(SeasonSpec.Club + ".YouthCandidatesPreview.Title"));
            data.YouthPreviewText = Text(r.Get(SeasonSpec.Club + ".YouthCandidatesPreview.YouthIntakeDescription"));
            data.YouthPreviewStatus = Text(r.Get(SeasonSpec.Club + ".YouthCandidatesPreview.YouthIntakeStatus"));
            data.YouthTeamName = Text(r.Get(SeasonSpec.Club + ".HighestLevelYouthTeam.Name"));
            data.YouthTeamName2 = Text(r.Get(SeasonSpec.Club + ".SecondHighestLevelYouthTeam.Name"));
            data.AverageAttendance = Positive(Number(r.Get(SeasonSpec.Team + ".AverageAttendance")));
            data.ExpectedAttendance = Positive(Number(r.Get(SeasonSpec.Club + ".AverageOrExpectedAttendance")));
            data.StadiumName = Text(r.Get(SeasonSpec.Team + ".Stadium.Name"));
            data.StadiumYear = Text(r.Get(SeasonSpec.Team + ".Stadium.YearBuilt"));
            data.StadiumCapacity = Positive(Int(r.Get(SeasonSpec.Team + ".Stadium.TotalCapacity")));
            data.SeasonTicketHolders = Positive(Int(r.Get(SeasonSpec.Club + ".SeasonTicketHolders")));
            data.HappinessIssueCount = Int(r.Get(SeasonSpec.Team + ".HappinessIssuesPlayerCount"));

            var firstTeam = new HashSet<string>(data.Players.Select(p => p.Name), StringComparer.Ordinal);
            foreach (var (key, label) in new[] { (SeasonSpec.YouthPlayers, data.YouthTeamName ?? "U18"), (SeasonSpec.YouthPlayers2, data.YouthTeamName2 ?? "U21") })
                foreach (var p in r.Items(key))
                {
                    var name = Text(p.Get("Name"));
                    if (name == null || firstTeam.Contains(name) || data.YouthPlayers.Any(y => y.Name == name)) continue;
                    var player = new PlayerSeason
                    {
                        Name = name,
                        PersonId = MatchLineups.ReadPersonId(p.Get(MatchLineups.PersonId)),
                        Age = Int(p.Get("Age")) ?? 0,
                        Appearances = Int(p.Get("ClubAppearancesThisSeason")) ?? 0,
                        Starts = FmStarts(p),
                        Goals = Int(p.Get("ClubGoalsThisSeason")) ?? 0,
                        Assists = Int(p.Get("ClubAssistsThisSeason")) ?? 0,
                        AverageRating = Math.Round(Number(p.Get("ClubAverageRatingThisSeason")) ?? 0, 2),
                        Minutes = Int(p.Get("Minutes.PropertyValue")) ?? 0,
                        ContractEnd = Date(p.Get("FullContract.EndDate")),
                        Attributes = PlayerAttributes.Read(attribute => p.Get("Attribute" + attribute + ".PropertyValue"), out var ranges),
                        AttrRange = ranges,
                        YouthTeam = label,
                    };
                    ReadYouthFields(p, player);
                    data.YouthPlayers.Add(player);
                }

            foreach (var key in new[] { SeasonSpec.YouthFixtures, SeasonSpec.YouthFixtures2 })
                foreach (var team in r.Items(key))
                {
                    string name = Text(team.Get("Name"));
                    if (name == null) continue;
                    foreach (var f in team.Items(key))
                    {
                        if (!Bool(f.Get("HasResult")) && !Bool(f.Get("IsLiveMatch")) && data.YouthUpcoming.Count < 24)
                        {
                            string uh = Text(f.Get("HomeTeam.Name")), ua = Text(f.Get("AwayTeam.Name"));
                            if (uh == name || ua == name) data.YouthUpcoming.Add(new YouthMatch { Team = name, Competition = Text(f.Get("Competition.Name")), Date = Date(f.Get("FixtureDate")), Home = uh == name, Opponent = uh == name ? ua : uh });
                        }
                        if (!Bool(f.Get("HasResult")) || Bool(f.Get("IsLiveMatch"))) continue;
                        string home = Text(f.Get("HomeTeam.Name")), away = Text(f.Get("AwayTeam.Name"));
                        int? hs = Int(f.Get("HomeScore")), aw = Int(f.Get("AwayScore"));
                        if (home == null || away == null || hs == null || aw == null) continue;
                        bool atHome = home == name;
                        if (!atHome && away != name) continue;
                        data.YouthMatches.Add(new YouthMatch
                        {
                            Team = name, Competition = Text(f.Get("Competition.Name")), Stage = Text(f.Get("StageName")),
                            Date = Date(f.Get("FixtureDate")), Home = atHome, Opponent = atHome ? away : home,
                            GoalsFor = atHome ? hs.Value : aw.Value, GoalsAgainst = atHome ? aw.Value : hs.Value,
                        });
                    }
                }
            data.Captain = Text(r.Get(SeasonSpec.Team + ".Captain.Name"));
            data.ViceCaptain = Text(r.Get(SeasonSpec.Team + ".ViceCaptain.Name"));
            try
            {
                foreach (var root in r.Items(SeasonSpec.ShortlistRoot))
                {
                    ReadScoutItems(root.Items(SeasonSpec.ShortlistCtx), data.Shortlist, SeasonSpec.ShortlistMax);
                    try { foreach (var sl in root.Items(SeasonSpec.ShortlistsAll)) if (Text(sl.Get("DisplayString")) is string sn) data.Shortlists.Add((sn, Text(sl.Get("CountString")), Text(sl.Get("IsDefault")) is string dd && (dd == "1" || dd.Equals("true", StringComparison.OrdinalIgnoreCase)))); } catch (Exception) { /* optional */ }
                    // v5.19.2: one line per session for the probe when the game says the shortlist has players but none came back.
                    var want = Int(root.Get("Manager.HumanShortlistPersonCount"));
                    if (data.Shortlist.Count == 0 && want > 0 && !_shortlistWarned)
                    {
                        _shortlistWarned = true;
                        warn?.Invoke($"Yagobi shortlist: game says {want} players, read 0 (HumanShortlistSearchType = {Text(root.Get("Manager.HumanShortlistSearchType")) ?? "?"})");
                    }
                }
            }
            catch (Exception) { /* optional: the older paths below */ }
            ReadScoutList(r, data.Shortlist, SeasonSpec.ShortlistMax, SeasonSpec.Shortlist, SeasonSpec.Shortlist2);
            // v5.19: the scouting pool (each list on its own: one that fails or is empty leaves the others as they are).
            try { foreach (var root in r.Items(SeasonSpec.SearchRoot)) ReadScoutItems(root.Items(SeasonSpec.SearchCtx), data.SearchList, SeasonSpec.SearchMax); } catch (Exception) { /* optional */ }
            try { ReadScoutList(r, data.SearchList, SeasonSpec.SearchMax, SeasonSpec.SearchList); } catch (Exception) { /* optional */ }
            try { ReadScoutList(r, data.ScoutedList, SeasonSpec.ScoutedMax, SeasonSpec.ScoutedList); } catch (Exception) { /* optional */ }
            // v5.19.1: the scouts' recruitment focuses ("진행 중인 집중" in the inbox): each focus's recommended players.
            try
            {
                foreach (var root in r.Items(SeasonSpec.ScoutFocusRoot))
                    foreach (var focus in root.Items(SeasonSpec.ScoutFocus))
                        ReadScoutItems(focus.Items(SeasonSpec.ScoutFocusPool), data.ScoutedList, SeasonSpec.ScoutedMax + SeasonSpec.FocusMax, true);
            }
            catch (Exception) { /* optional */ }

            try
            {
                foreach (var key in new[] { SeasonSpec.RivalsFierce, SeasonSpec.RivalsOther })
                    foreach (var x in r.Items(key))
                    {
                        string name = null;
                        foreach (var path in SeasonSpec.RivalNames) { name = Text(x.Get(path)); if (name != null) break; }
                        var into = key == SeasonSpec.RivalsFierce ? data.RivalsFierce : data.RivalsOther;
                        if (name != null && name.Length <= 60 && !into.Contains(name) && into.Count < 16) into.Add(name);
                    }
            }
            catch (Exception) { }

            foreach (var p in r.Items(SeasonSpec.Promises))
            {
                var title = Text(p.Get("InteractionPromiseTitle")) ?? Text(p.Get("TargetTitle"));
                if (title == null) continue;
                data.Promises.Add(new PromiseInfo
                {
                    Title = title,
                    Description = Text(p.Get("InteractionPromiseDescription")),
                    Status = Text(p.Get("InteractionPromiseStatusText")),
                    Target = Text(p.Get("TargetTitle")),
                    DaysLeft = Int(p.Get("InteractionPromiseDaysRemaining")),
                    Percent = Int(p.Get("InteractionPromiseTimePassedPercentage")),
                    Ongoing = Bool(p.Get("InteractionPromiseOngoing")),
                    End = Date(p.Get("EndDate")),
                });
            }

            foreach (var i in r.Items(SeasonSpec.HappinessIssues))
            {
                var description = Text(i.Get("Description"));
                if (description == null) continue;
                data.Issues.Add(new DressingIssue
                {
                    Description = description,
                    Player = Text(i.Get("Player.Name")),
                    Severity = Text(i.Get("SeverityString")),
                    SeverityLevel = Int(i.Get("Severity")),
                    Agreeing = Int(i.Get("PlayersAgreeingCount")),
                    Disagreeing = Int(i.Get("PlayersDisagreeingCount")),
                });
            }
        }

        private static void BuildPlayers(GameRecord r, SeasonData data, Action<string> warn = null)
        {
            foreach (var p in r.Items(SeasonSpec.Players))
            {
                var name = Text(p.Get("Name"));
                if (name == null) continue;
                data.Players.Add(new PlayerSeason
                {
                    Name = name,
                    PersonId = MatchLineups.ReadPersonId(p.Get(MatchLineups.PersonId)),
                    Age = Int(p.Get("Age")) ?? 0,
                    Appearances = Int(p.Get("ClubAppearancesThisSeason")) ?? 0,
                    Starts = FmStarts(p),
                    Goals = Int(p.Get("ClubGoalsThisSeason")) ?? 0,
                    Assists = Int(p.Get("ClubAssistsThisSeason")) ?? 0,
                    AverageRating = Math.Round(Number(p.Get("ClubAverageRatingThisSeason")) ?? 0, 2),
                    Minutes = Int(p.Get("Minutes.PropertyValue")) ?? 0,
                    ContractEnd = Date(p.Get("FullContract.EndDate")),
                    ClubJoined = Date(p.Get("ClubJoinDate")),
                    LoanIn = string.IsNullOrWhiteSpace(p.Get("IsLoanIn")) ? (bool?)null : Bool(p.Get("IsLoanIn")) || p.Get("IsLoanIn").Trim() == "1",
                    LoanFrom = Text(p.Get("OnLoanFrom.Name")),
                    Ca = HiddenValues.AbilityMode >= 1 ? HiddenValues.ReadAbility(p.Get, false) : null,
                    Pa = HiddenValues.AbilityMode >= 2 ? HiddenValues.ReadAbility(p.Get, true) : null,
                    WeeklyWage = Wage(p, out var shownWage),
                    WageShown = shownWage,
                    SquadNumber = Positive(Int(p.Get("SquadNumber")) ?? Int(p.Get("SquadNumber.PropertyValue"))),
                    Attributes = PlayerAttributes.Read(name => p.Get("Attribute" + name + ".PropertyValue"), out var ranges),
                    AttrRange = ranges,
                });
                ReadYouthFields(p, data.Players[data.Players.Count - 1]);
            }
            if (data.Players.Count == 0) throw new InvalidOperationException("no players");
            if (!_wageWarned && data.Players.Count >= 5 && data.Players.All(x => x.WeeklyWage == null))
            {
                _wageWarned = true; // 5.23.x (#147): say once what the game handed over, so a report shows why wages are "-"
                var sample = r.Items(SeasonSpec.Players).Select(x => x.Get("FullContract.Wage") ?? x.Get("FullContract.Wage.PropertyValue")).FirstOrDefault(x => x != null);
                var fields = r.Items(SeasonSpec.Players).Select(x => string.Join(", ", x.Values.Where(v => v.Key.StartsWith(WagePrefix, StringComparison.Ordinal)).Take(8)
                    .Select(v => v.Key.Substring(WagePrefix.Length) + "=" + (v.Value == null ? "" : v.Value.Length > 24 ? v.Value.Substring(0, 24) : v.Value)))).FirstOrDefault(x => x.Length > 0);
                warn?.Invoke("Wages unreadable for all " + data.Players.Count + " players; FullContract.Wage = " + (sample == null ? "(none)" : "'" + (sample.Length > 60 ? sample.Substring(0, 60) : sample) + "'")
                    + "; fields: " + (fields ?? "(none)"));
            }
            MarkLoansAndLateArrivals(data, Number(r.Get(SeasonSpec.Club + ".PlayersOutOnLoanCount")) is double outN && outN >= 0 ? (int?)Math.Round(outN) : null);   // loan-cap-v1
            data.CompetitiveMatches = data.Matches.Count(m => !m.Friendly);
            data.PlayerOfTheSeason = PickPlayerOfTheSeason(data.Squad.ToList(), data.CompetitiveMatches, out data.PlayerOfTheSeasonMinimum);
        }

        /// <summary>
        /// The game's squad list still contains players sent out on loan, and its season
        /// statistics count every club match a player played, for whichever club (verified:
        /// a player loaned out on 29 June still showed matches in August). Loaned-out players
        /// are therefore kept out of the club's statistics, and players who joined during the
        /// season are flagged. Both are recognised from this season's transfers.
        /// </summary>
        private static SeasonData.BestPick ReadPick(GameRecord p)
        {
            string name = Text(p.Get("Player.Name"));
            if (name == null) return null;
            return new SeasonData.BestPick
            {
                Name = name, Position = Text(p.Get("PositionString")) ?? Text(p.Get("Position")), Team = Text(p.Get("Team.Name")),
                Rating = Number(p.Get("AverageRating")), Goals = Int(p.Get("Goals")), Apps = Int(p.Get("Appearances")),
            };
        }

        /// <summary>rc-shape-v1: FM's 사용한 포메이션 rows → the shape used for the most minutes, with and without the ball.</summary>
        private static void ReadShapes(GameRecord r, SeasonData data)
        {
            var holder = r.Items(SeasonSpec.ShapeUse).FirstOrDefault(); if (holder == null) return;
            (string, double?)? Top(string key)
            {
                string best = null; double bestMin = -1; double? bestPct = null;
                foreach (var item in holder.Items(key))
                {
                    string f = Text(item.Get("FormationType"))?.Trim();
                    if (string.IsNullOrEmpty(f) || !System.Text.RegularExpressions.Regex.IsMatch(f, @"^\d(-\d){2,4}")) continue;
                    double? pct = Number(item.Get("FormationUsedPercentage")) ?? Lead(Text(item.Get("FormationUsedPercentage")));
                    double min = Number(item.Get("FormationUsedMinutes")) ?? Lead(Text(item.Get("FormationUsedMinutes"))) ?? (pct ?? 0);
                    if (min > bestMin) { best = f; bestMin = min; bestPct = pct is double p && p > 0 && p <= 100 ? Math.Round(p) : (double?)null; }
                }
                return best == null ? null : (best, bestPct);
            }
            data.ShapeInPossession = Top(SeasonSpec.ShapeIp);
            data.ShapeOutOfPossession = Top(SeasonSpec.ShapeOop);
        }
        private static double? Lead(string text)
        {
            if (string.IsNullOrWhiteSpace(text)) return null;
            var m = System.Text.RegularExpressions.Regex.Match(text.Replace(",", ""), @"-?\d+(\.\d+)?");
            return m.Success && double.TryParse(m.Value, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var v) ? v : (double?)null;
        }

        /// <summary>v5.17.5: the league's Team of the Week and its award line-ups, as the game shows them.</summary>
        private static void ReadGameTeams(GameRecord r, SeasonData data)
        {
            foreach (var w in r.Items(SeasonSpec.GameTotw))
            {
                data.GameTeamOfWeekTitle = Text(w.Get("AwardPeriodString")) ?? Text(w.Get("MediaNewsSubjectString")) ?? Text(w.Get("Name"));
                foreach (var p in w.Items(SeasonSpec.GameTotw)) if (ReadPick(p) is { } pick) data.GameTeamOfWeek.Add(pick);
            }
            foreach (var a in r.Items(SeasonSpec.GameAwardTeams))
            {
                var team = new SeasonData.GameAwardTeam { Name = Text(a.Get("Name")), Period = Text(a.Get("AwardPeriodString")) };
                foreach (var p in a.Items(SeasonSpec.GameAwardTeams)) if (ReadPick(p) is { } pick) team.Players.Add(pick);
                if (team.Name != null && team.Players.Count >= 5) data.GameAwardTeams.Add(team);
            }
        }

        private static void MarkLoansAndLateArrivals(SeasonData data, int? cap = null)
        {
            var loanedOut = new Dictionary<string, TransferDeal>(StringComparer.Ordinal);
            foreach (var deal in data.Departures.Where(t => t.Loan && t.Player != null))
                if (!loanedOut.TryGetValue(deal.Player, out var known) || (deal.Date ?? DateTime.MinValue) > (known.Date ?? DateTime.MinValue))
                    loanedOut[deal.Player] = deal;

            var firstMatch = data.Matches.Where(m => !m.Friendly && m.Date != null).Select(m => m.Date.Value).DefaultIfEmpty().Min();
            var lateArrivals = new HashSet<string>(
                data.Arrivals.Where(t => t.Player != null && t.Date != null && firstMatch != default && t.Date.Value > firstMatch)
                    .Select(t => t.Player), StringComparer.Ordinal);

            // Came back later in the season (recalled or re-signed)? Then they count again.
            var away = data.Players.Where(p => p.Name != null && loanedOut.ContainsKey(p.Name)
                && !data.Arrivals.Any(a => a.Player == p.Name && a.Date != null && loanedOut[p.Name].Date != null && a.Date > loanedOut[p.Name].Date)).ToList();
            // loan-cap-v1 (PC 12-10 Venezia 4/14: 야고비 36명, FM 성인 선수단 44): a loan that ended (back in January, now unregistered)
            // has no arrival in FM's transfer list, so its summer departure kept the man 'out on loan'. FM's own count of players out
            // on loan caps it: the newest loan deals are the ones still running.
            // loan-flag-v1 (GitHub #144/#207, PC 12-13 Nottingham: Cuiabano out at VDG showed 19 출전 / 16 선발 as ours, '팀 도움 3위'):
            // a loan agreed before this season has no departure in this season's transfer list, so FM's own 'LoanClub' on the
            // player decides too. Those count first; the deal-based ones fill up to FM's out-on-loan count.
            // loan-flag-v2 (Fable 12-13): not a borrowed man (IsLoanIn may be empty, so also OnLoanFrom and this season's loan
            // arrivals; FM puts our own club in his LoanClub), not one who came back after a loan departure, and names compared
            // without spaces. More flags than FM's out-on-loan count means the flag cannot be trusted: then deals alone decide.
            string Bare(string s) => new string((s ?? "").Where(ch => !char.IsWhiteSpace(ch)).ToArray());
            var loanArrivals = new HashSet<string>(data.Arrivals.Where(t => t.Loan && t.Player != null).Select(t => t.Player), StringComparer.Ordinal);
            bool Ours(string s) => string.Equals(Bare(s), Bare(data.Club), StringComparison.OrdinalIgnoreCase)
                || string.Equals(Bare(s), Bare(data.ClubLongName), StringComparison.OrdinalIgnoreCase);
            var flagged = data.Players.Where(p => p.Name != null && p.LoanIn != true && (string.IsNullOrWhiteSpace(p.LoanFrom) || Ours(p.LoanFrom))
                && !loanArrivals.Contains(p.Name) && !string.IsNullOrWhiteSpace(p.LoanClubName)
                && !string.Equals(Bare(p.LoanClubName), Bare(data.Club), StringComparison.OrdinalIgnoreCase)
                && !string.Equals(Bare(p.LoanClubName), Bare(data.ClubLongName), StringComparison.OrdinalIgnoreCase)
                && !(loanedOut.TryGetValue(p.Name, out var dep) && data.Arrivals.Any(a => a.Player == p.Name && a.Date != null && dep.Date != null && a.Date > dep.Date))).ToList();
            if (cap is int fc && fc >= 0 && flagged.Count > fc) flagged.Clear();
            away = away.Where(p => !flagged.Contains(p)).ToList();
            if (cap is int c && c >= 0 && away.Count > Math.Max(0, c - flagged.Count))
                away = away.OrderByDescending(p => loanedOut[p.Name].Date ?? DateTime.MinValue).Take(Math.Max(0, c - flagged.Count)).ToList();
            var awaySet = new HashSet<PlayerSeason>(away.Concat(flagged));
            foreach (var p in data.Players)
            {
                if (awaySet.Contains(p))
                {
                    p.LoanedOut = true;
                    p.LoanClub = loanedOut.TryGetValue(p.Name, out var deal) && deal.OtherClub != null ? deal.OtherClub : p.LoanClubName;
                }
                p.JoinedMidSeason = !p.LoanedOut && lateArrivals.Contains(p.Name);
            }
        }

        /// <summary>
        /// Player of the season: the highest average rating among players who appeared in at
        /// least two thirds of the club's competitive matches; ties go to goals plus assists.
        /// When the number of matches is unknown, the most-used player's appearances are the
        /// reference instead.
        /// </summary>
        public static PlayerSeason PickPlayerOfTheSeason(List<PlayerSeason> players, int clubMatches, out int minimum)
        {
            int reference = clubMatches > 0 ? clubMatches : (players.Count == 0 ? 0 : players.Max(p => p.Appearances));
            minimum = (int)Math.Ceiling(reference * 2 / 3.0);
            if (reference == 0) return null;
            int min = minimum;
            return players
                .Where(p => p.AverageRating > 0 && p.Appearances >= min)
                .OrderByDescending(p => p.AverageRating)
                .ThenByDescending(p => p.Goals + p.Assists)
                .ThenByDescending(p => p.Appearances)
                .FirstOrDefault();
        }

        private static void BuildTransfers(GameRecord r, SeasonData data)
        {
            var root = r.Items(SeasonSpec.Transfers).FirstOrDefault()
                       ?? throw new InvalidOperationException("transfer info missing");
            if (!root.Lists.ContainsKey(SeasonSpec.TransfersIn) && !root.Lists.ContainsKey(SeasonSpec.TransfersOut))
                throw new InvalidOperationException("transfer lists missing");

            TransferDeal Deal(GameRecord t, bool arrival) => new TransferDeal
            {
                Player = Text(t.Get("Player.Name")) ?? "?",
                PersonId = MatchLineups.ReadPersonId(t.Get(MatchLineups.PersonId)),
                OtherClub = Text(t.Get(arrival ? "SellingTeam.Name" : "BuyingTeam.Name")),
                OtherClubId = TrophyPack.DatabaseId(t.Get(arrival ? "SellingTeam.DatabaseId" : "BuyingTeam.DatabaseId")),
                Fee = Number(t.Get("Fee")) ?? 0,
                Loan = Bool(t.Get("IsOnLoan")),
                Date = Date(t.Get("Date")),
            };
            TransferDeal Out(GameRecord t) => Now(Deal(t, false), t);
            TransferDeal Now(TransferDeal deal, GameRecord t)
            {
                try
                {
                    deal.NowClub = Text(t.Get("Player.Club.Name"));
                    deal.NowClubId = TrophyPack.DatabaseId(t.Get("Player.Club.UniqueId"));
                    deal.NowDivision = Text(t.Get("Player.Club.Division.Name"));
                    deal.NowPosition = Text(t.Get("Player.BestPositionShortString"));
                    deal.NowValueMin = Text(t.Get("Player.ScoutedMinValue"));
                    deal.NowValueMax = Text(t.Get("Player.ScoutedMaxValue"));
                    if (deal.NowValueMin == null && deal.NowValueMax == null)
                    {
                        // "£1.2M - £3.5M" (or one amount) as the profile shows it.
                        var range = Text(t.Get("Player.TransferValueRange.TransferValueRangeString"));
                        if (range != null)
                        {
                            var parts = range.Split(new[] { " - ", " – ", "~", " to " }, StringSplitOptions.RemoveEmptyEntries);
                            deal.NowValueMin = parts[0].Trim();
                            deal.NowValueMax = parts[parts.Length - 1].Trim();
                        }
                    }
                    int? I(string path) => Number(t.Get(path)) is double v ? (int?)Math.Round(v) : null;
                    deal.NowAge = I("Player.Age");
                    deal.NowApps = I("Player.ClubAppearancesThisSeason");
                    deal.NowGoals = I("Player.ClubGoalsThisSeason");
                    deal.NowAssists = I("Player.ClubAssistsThisSeason");
                    deal.NowRating = Number(t.Get("Player.ClubAverageRatingThisSeason")) is double r && r > 0 && r <= 10 ? r : null;
                }
                catch (Exception) { /* the deal itself is enough */ }
                return deal;
            }
            data.Arrivals = root.Items(SeasonSpec.TransfersIn).Select(t => Now(Deal(t, true), t)).ToList();
            data.Departures = root.Items(SeasonSpec.TransfersOut).Select(Out).ToList();
            data.PastDepartures = new List<TransferDeal>();
            for (int back = 1; back <= SeasonSpec.PastTransferYears; back++)
            {
                try
                {
                    var past = r.Items(SeasonSpec.PastTransfers + back).FirstOrDefault();
                    if (past == null) continue;
                    foreach (var t in past.Items(SeasonSpec.TransfersOut))
                    {
                        var deal = Out(t);
                        // The game may answer an earlier "Year" with this season's list: keep only older deals.
                        if (data.Departures.Any(x => x.Player == deal.Player && x.Date == deal.Date)) continue;
                        if (data.PastDepartures.Any(x => x.Player == deal.Player && x.Date == deal.Date)) continue;
                        data.PastDepartures.Add(deal);
                    }
                }
                catch (Exception) { }
            }
            data.FeesPaid = data.Arrivals.Sum(t => t.Fee);
            data.FeesReceived = data.Departures.Sum(t => t.Fee);
            data.NetSpend = data.FeesPaid - data.FeesReceived;
        }

        private static void BuildFinances(GameRecord r, SeasonData data)
        {
            data.BalanceEnd = Number(r.Get(SeasonSpec.Club + ".OverallBalance"));
            data.Income = Number(r.Get(SeasonSpec.Club + ".TotalIncomeThisSeason"));
            data.Expenditure = Number(r.Get(SeasonSpec.Club + ".TotalExpenditureThisSeason"));
            data.PreviousIncome = Number(r.Get(SeasonSpec.Club + ".TotalIncomeLastSeason"));
            data.PreviousExpenditure = Number(r.Get(SeasonSpec.Club + ".TotalExpenditureLastSeason"));
            data.ProjectedProfit = ProjectionValue(r, SeasonSpec.Club + ".ProjectionProfitLoss.ProjectionEndOfSeasonOne");
            data.WeeklyWages = Number(r.Get(SeasonSpec.Club + ".CurrentWageSpending"));
            double? Budget(string key) => Number(r.Get(key)) is double n && n >= 0 ? n : null;   // -1 = no wage budget set (it was shown as -1838원)
            data.WeeklyWageBudget = Budget(SeasonSpec.Club + ".WageBudget");
            data.TransferBudget = Number(r.Get(SeasonSpec.Club + ".TransferBudget"));
            data.TransferBudgetStart = Number(r.Get(SeasonSpec.Club + ".OriginalTransferBudget"));
            data.TransferBudgetNext = Number(r.Get(SeasonSpec.Club + ".TransferBudgetNextSeason"));
            data.WageBudgetRemaining = Number(r.Get(SeasonSpec.Club + ".RemainingWageBudget"));
            data.WageBudgetNext = Budget(SeasonSpec.Club + ".WageBudgetNextSeason");
            data.TransferSpend = Number(r.Get(SeasonSpec.Club + ".TransferExpenditureThisSeason"));
            data.TransferPolicy = Text(r.Get(SeasonSpec.Club + ".TransferPolicy"));
            data.LoanedOutCount = Number(r.Get(SeasonSpec.Club + ".PlayersOutOnLoanCount")) is double loans ? (int?)Math.Round(loans) : null;
            data.FinancialStatus = Text(r.Get(SeasonSpec.Club + ".FinancialStatus.DisplayValue"));
            data.IncomeBreakdown = FinanceBreakdown(r, SeasonSpec.IncomeBreakdown);
            data.ExpenditureBreakdown = FinanceBreakdown(r, SeasonSpec.ExpenditureBreakdown);

            // Balance history: one point per month. The season starts on 1 July for seasons
            // named "2026/27" and on 1 January for calendar-year seasons named "2026".
            var start = SeasonStart(data.Season);
            if (start != null)
            {
                double bestDistance = 20; // days; no usable point = "data unavailable"
                foreach (var point in r.Items(SeasonSpec.BalanceHistory))
                {
                    var date = Date(point.Get("GraphPointX"));
                    var value = Number(point.Get("GraphPointY"));
                    if (date == null || value == null) continue;
                    data.BalanceHistory.Add((date.Value, value.Value));   // coffer-v1
                    double distance = Math.Abs((date.Value - start.Value).TotalDays);
                    if (distance > bestDistance) continue;
                    bestDistance = distance;
                    data.BalanceStart = value;
                    data.BalanceStartDate = date;
                }
            }
            if (data.BalanceEnd == null) throw new InvalidOperationException("balance missing");
        }

        private static List<(string Name, double? Amount, string Display)> FinanceBreakdown(GameRecord record, string key) =>
            record.Items(key)
                .Select(row => (Name: Text(row.Get("Name")), Amount: Number(row.Get("PropertyValue")), Display: Text(row.Get("DisplayValue"))))
                .Where(row => row.Name != null && (row.Amount != null || row.Display != null)).ToList();

        private static Confidence BuildConfidence(GameRecord r, string who)
        {
            string c = SeasonSpec.Confidence + "." + who;
            return new Confidence
            {
                Overall = Text(r.Get(c + "ConfidenceOverallString")),
                Matches = Text(r.Get(c + "MatchString")),
                Squad = Text(r.Get(c + "SquadConfidenceString")),
                Transfers = Text(r.Get(c + "TransferConfidenceOverallSummaryText")),
                Vision = Text(r.Get(c + "VisionString")),
                Highlights = r.Items(who + "Highlights").Select(i => Text(i.Get("."))).Where(s => s != null).ToList(),
                Criticism = r.Items(who + "Criticism").Select(i => Text(i.Get("."))).Where(s => s != null).ToList(),
            };
        }

        private static bool HasConfidence(Confidence confidence) =>
            confidence.Overall != null || confidence.Matches != null || confidence.Squad != null ||
            confidence.Transfers != null || confidence.Vision != null ||
            confidence.Highlights.Count > 0 || confidence.Criticism.Count > 0;

        private static void AddCompetitionId(SeasonData data, string name, string rawId)
        {
            if (name == null) return;
            if (TrophyPack.DatabaseId(rawId) is uint id)
                data.CompetitionIds[name] = id;
            else if (TrophyPack.KnownId(name, data.Division) is uint known)
                data.CompetitionIds.TryAdd(name, known);
        }

        private static void ReadTitles(GameRecord raw, SeasonData data, bool finalReview)
        {
            var holders = raw.Items(SeasonSpec.AwardTeam).Concat(raw.Items(SeasonSpec.Objectives)).ToArray();
            var summary = holders.Concat(holders.SelectMany(team => team.Items(SeasonSpec.SummaryObject)))
                .SelectMany(team => team.Items(SeasonSpec.Honours));
            foreach (var row in summary)
            {
                var competition = Text(row.Get("Competition.Name")) ?? Text(row.Get("CompetitionLongName"));
                if (competition != null && (ConfirmedWinner(row.Get("DisplayString")) || ConfirmedWinner(row.Get("Results"))))
                    data.ConfirmedTitles.Add(competition);
            }

            // A conventional completed league table, plus a fixture list for the same season.
            // In split leagues a first-place stage alone does not prove a title.
            int played = data.Total?.Played ?? 0;
            var leagueGames = data.Matches.Where(m => m.League).ToArray();
            bool premierLeagueComplete = TrophyPack.KnownId(data.Division, data.Division) == 11 && played == 38 &&
                data.LeaguePosition == 1 && !data.LeagueFromFixtures && data.Standings.Count == 20 &&
                data.Standings.All(row => row.Record.Played == 38);
            if (premierLeagueComplete || PremierLeagueClinched(data) ||
                (data.Division != null && data.LeaguePosition == 1 && data.LeagueFixturesRemaining == 0 &&
                data.PlayOffFixturesRemaining == 0 && !data.LeagueFromFixtures && played > 0 &&
                finalReview && played == leagueGames.Length &&
                data.Standings.Count >= 2 && data.Standings.All(row => row.Record.Played == played) &&
                leagueGames.Select(game => game.Opponent).Distinct().Count() == data.Standings.Count - 1))
                data.ConfirmedTitles.Add(data.Division);

            var fixtures = Nested(raw, SeasonSpec.Fixtures, SeasonSpec.Fixtures);
            foreach (var fixture in fixtures)
            {
                var name = Text(fixture.Get("Competition.Name"));
                if (name == null || Bool(fixture.Get("Competition.IsFriendly"))) continue;
                var editions = Nested(fixture, SeasonSpec.CompetitionHistory, SeasonSpec.CompetitionHistory)
                    .Where(row => SeasonEnd.MatchesHistoryEdition(data.Season, row.Get("Year"))).ToArray();
                if (editions.Length == 1 && (MatchesClub(Text(editions[0].Get("FirstPlaced.Name"))) ||
                    MatchesClub(Text(editions[0].Get("FirstPlaced.Team.Name")))))
                    data.ConfirmedTitles.Add(name);
            }

            foreach (var group in fixtures.Where(f => !Bool(f.Get("IsPlayOffs")) &&
                SeasonEnd.IsCompetitiveCup(data.Division, Text(f.Get("Competition.Name")), f.Get("Competition.IsFriendly")))
                .GroupBy(f => Text(f.Get("Competition.Name")), StringComparer.Ordinal))
            {
                var finals = group.Where(f => Bool(f.Get("IsCupFinal"))).ToArray();
                // A single confirmed final; a won leg alone cannot establish a two-leg title.
                if (finals.Length != 1 || group.Any(f => !Bool(f.Get("HasResult")))) continue;
                var final = finals[0];
                int? home = Int(final.Get("HomeScore")), away = Int(final.Get("AwayScore"));
                bool homeWon = Text(final.Get("HomeTeam.Name")) == data.Club && (home > away || Bool(final.Get("HomeTeamWon")));
                bool awayWon = Text(final.Get("AwayTeam.Name")) == data.Club && (away > home || Bool(final.Get("AwayTeamWon")));
                if (homeWon || awayWon) data.ConfirmedTitles.Add(group.Key);
            }

            bool MatchesClub(string winner) => winner != null &&
                (string.Equals(winner, data.Club, StringComparison.OrdinalIgnoreCase) ||
                 string.Equals(winner, data.ClubLongName, StringComparison.OrdinalIgnoreCase));
        }

        private static bool PremierLeagueClinched(SeasonData data)
        {
            const int matchesPerClub = 38;
            if (TrophyPack.KnownId(data.Division, data.Division) != 11 || data.LeaguePosition != 1 ||
                data.LeagueFromFixtures || data.PointsFromTable is not int points ||
                data.Standings.Count != 20 || data.Standings.Select(row => row.Team).Distinct().Count() != 20)
                return false;
            var rivals = data.Standings.Where(row => row.Team != data.Club).ToArray();
            return rivals.Length == 19 && rivals.All(row => row.Record.Played is >= 0 and <= matchesPerClub &&
                row.Points is int rivalPoints && points > rivalPoints + 3 * (matchesPerClub - row.Record.Played));
        }

        private static bool ConfirmedWinner(string input) => Text(input)?.TrimEnd('.', '!').ToLowerInvariant() is
            "champion" or "champions" or "winner" or "winners" or "league champions" or "cup winners" or
            "우승" or "우승팀" or "우승 팀" or "챔피언" or "şampiyon";

        // Items of an inner list, across all items of an outer list.
        private static List<GameRecord> Nested(GameRecord r, string outer, string inner)
        {
            var result = new List<GameRecord>();
            foreach (var parent in r.Items(outer)) result.AddRange(parent.Items(inner));
            return result;
        }

        // A projection point is a small record; take its numeric value field.
        private static double? ProjectionValue(GameRecord r, string path)
        {
            foreach (var suffix in new[] { ".PropertyValue", ".Value", ".GraphPointY" })
            {
                var value = Number(r.Get(path + suffix));
                if (value != null) return value;
            }
            return null;
        }

        /// <summary>First day of the season: 1 July of the first year for "2026/27", 1 January for "2026".</summary>
        public static DateTime? SeasonStart(string seasonName)
        {
            if (seasonName == null || seasonName.Length < 4 || !int.TryParse(seasonName.Substring(0, 4), out var year)) return null;
            return seasonName.Length > 4 ? new DateTime(year, 7, 1) : new DateTime(year, 1, 1);
        }

        // ── Value parsing ──────────────────────────────────────────────────

        public static string Text(string raw)
        {
            if (raw == null) return null;
            var text = GameText.StripLink(raw);
            // Most names and numerical answers are already in display form. Only
            // split when leading/trailing/repeated or non-ASCII whitespace needs folding.
            for (int i = 0; i < text.Length; i++)
            {
                if (!char.IsWhiteSpace(text[i])) continue;
                if (text[i] == ' ' && i > 0 && i + 1 < text.Length && text[i - 1] != ' ') continue;
                text = string.Join(" ", text.Split((char[])null, StringSplitOptions.RemoveEmptyEntries));
                break;
            }
            if (text.Length == 0) return null;
            // An unresolved object prints as its class name; never let that into the report.
            if (text.StartsWith("FM.", StringComparison.Ordinal) || text.StartsWith("SI.", StringComparison.Ordinal)
                || text.StartsWith("System.", StringComparison.Ordinal)) return null;
            return text;
        }

        public static double? Number(string raw) =>
            raw != null && double.TryParse(raw.Trim(), NumberStyles.Float, CultureInfo.InvariantCulture, out var n)
            && double.IsFinite(n) ? n : null;

        public static int? Int(string raw)
        {
            var n = Number(raw);
            return n == null ? null : (int)Math.Round(n.Value);
        }

        public static bool Bool(string raw) => string.Equals(raw?.Trim(), "True", StringComparison.OrdinalIgnoreCase);

        public static DateTime? Date(string raw)
        {
            if (raw == null) return null;
            if (GameText.TryParseGameDate(raw, out var gameDate)) return gameDate;
            return DateTime.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed) ? parsed : null;
        }
    }
}
