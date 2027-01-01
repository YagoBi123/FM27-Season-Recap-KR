using System.Linq;
namespace SeasonReview
{
    /// <summary>
    /// Everything the report reads from the game. Most paths come from the upstream runtime
    /// property dump (see docs/UPSTREAM-DISCOVERY.md). A missing starts field falls back to minutes.
    /// </summary>
    internal static class SeasonSpec
    {
        public const string Team = "GameCurrentManagerClubTeam";
        public const string Club = Team + ".Club";
        public const string Division = Team + ".Division";
        public const string Confidence = Team + ".TeamConfidence";
        public const string InjurySummary = Team + ".SeasonInjurySummaryData";

        // Result list names
        public const string Players = "Players";
        public const string Fixtures = "Fixtures";
        public const string Stages = "Stages";
        public const string AllStages = "AllStages";
        public const string StageChildren = "StageChildren";
        public const string MediaPredictions = "MediaPredictions";
        public const string LeagueTable = "LeagueTable";
        public const string Transfers = "Transfers";
        public const string TransfersIn = "Division.SeasonTransferInfo.SeasonTransfersInPlayers";
        public const string TransfersOut = "Division.SeasonTransferInfo.SeasonTransfersOutPlayers";
        /// <summary>v5.16: the club's departures of earlier seasons (key + number of years back), for "where are they now".</summary>
        public const string PastTransfers = "PastTransfers";
        public const int PastTransferYears = 3;
        /// <summary>v5.16: where a departed player is now and how his season goes (all visible on his profile in the game).</summary>
        public static readonly string[] TransferNowValues =
        {
            "Player.Club.Name", "Player.Club.UniqueId", "Player.Club.Division.Name", "Player.Age", "Player.BestPositionShortString",
            "Player.ClubAppearancesThisSeason", "Player.ClubGoalsThisSeason", "Player.ClubAssistsThisSeason", "Player.ClubAverageRatingThisSeason",
            "Player.ScoutedMinValue", "Player.ScoutedMaxValue",
            // The value range the player profile shows (the scouted values need the "human" context; this one is what other mods read).
            "Player.TransferValueRange.TransferValueRangeString", "Player.TransferValueRange.TransferValueRangeMaxValue",
        };
        public const string Objectives = "Objectives";
        public const string BalanceHistory = "BalanceHistory";
        public const string IncomeBreakdown = "IncomeBreakdown";
        public const string ExpenditureBreakdown = "ExpenditureBreakdown";
        public const string PastInjuries = "PastInjuries";
        public const string CurrentInjuries = "CurrentInjuryList";
        public const string PlayerInjuryHistory = "InjuriesHistory";
        public const string AwardManager = "AwardManager";
        public const string AwardTeam = "AwardTeam";
        public const string Honours = "SeasonHonours";
        public const string CompetitionHistory = "CompetitionHistory";
        public const string SummaryObject = "SeasonSummaryObject";
        public const string LeagueTransfers = "LeagueTransfers";
        public const string LiveStages = "LiveStages", LiveScores = "LiveScores", LiveScoresCup = "LiveScoresCup";
        // v5.0: youth teams, promises and the dressing room (all optional; an empty list just hides its part).
        public const string YouthPlayers = "YouthPlayers", YouthPlayers2 = "YouthPlayers2", Promises = "Promises", HappinessIssues = "HappinessIssues";
        // v5.2: the manager's shortlist (the game's path is tried two ways; an empty list hides the comparison).
        public const string Shortlist = "Shortlist", Shortlist2 = "Shortlist2";
        /// <summary>v5.19: the scouting pool beyond the shortlist: the game's player search list (the 선수 검색 screen, first rows in
        /// the game's own order) and the scouting centre's players (scout reports). Both optional: an empty list hides its part.</summary>
        public const string SearchList = "SearchList", ScoutedList = "ScoutedList";
        public const int SearchMax = 60, ScoutedMax = 40;
        /// <summary>v5.19.1: the scouts' recruitment focuses (the inbox's "진행 중인 집중 업데이트"): their recommended players.
        /// Read under our team (the manager's ScoutingInfo wants the "team" context).</summary>
        public const string ScoutFocusRoot = "ScoutFocusRoot", ScoutFocus = "ScoutFocus", ScoutFocusPool = "ScoutFocusPool";
        /// <summary>v5.19.2: the shortlist read the way FM 27's 영입 명단 screen reads it (contexts team + IsPlayerRecruitment).</summary>
        public const string ShortlistRoot = "ShortlistRoot", ShortlistCtx = "ShortlistCtx", ShortlistsAll = "ShortlistsAll";
        /// <summary>v5.19.2: the 선수 데이터베이스 search list, read with that screen's contexts (team + Type = 1).</summary>
        public const string SearchRoot = "SearchRoot", SearchCtx = "SearchCtx";
        public const int FocusMax = 60;
        /// <summary>v5.17.5: the league's own Team of the Week, and its award line-ups (Team of the Year and similar).</summary>
        public const string GameTotw = "GameTotw", GameAwardTeams = "GameAwardTeams";
        /// <summary>v5.12: how many shortlisted players are read (the scouting desk ranks them).</summary>
        public const int ShortlistMax = 200; // v5.19.1: big shortlists (was 40) · sl-all-v1 (jacob 12-09 "다 넣자"): 200, read time logged
        // v5.0: the youth teams' own matches (youth league, FA Youth Cup…).
        public const string YouthFixtures = "YouthFixtures", YouthFixtures2 = "YouthFixtures2";
        /// <summary>What Yagobi's youth part reads of every player (all visible in the game; hidden values are never read).</summary>
        public static readonly string[] YouthValues =
        {
            "BestPositionShortString", "BestRole", "Height", "ScoutedStrongestArea", "ScoutedWeakestArea", "HomeGrownStatusText",
            "LoanClub.Name", "LoanAppearances", "LoanGoals", "LoanAssists", "LoanAverageRating", "Morale",
            // v5.14: the two percentages of the game's own squad screen (컨디션 · 경기력). Names the game does not know simply stay empty.
            "Condition", "ConditionString", "MatchSharpness", "MatchSharpnessString", "Sharpness", "MatchFitness",
            "InternationalDebutDate", "InternationalCapsAndGoalsString", "InternationalAppearancesThisSeason",
            "ScoutedMinValue", "ScoutedMaxValue",
            // own-value-v1 (PC 01-02: "몸값 모름" for our own men): the scouted values are for other clubs' men; this is the range his own page shows.
            "TransferValueRange.TransferValueRangeString",
            // v5.1: nationality (Yagobi's local-players challenge and the paper).
            "Nation.Name",
            // v5.23 📒 라인업 북 profile: every position the player can play and his feet (FM's own words; empty when the game does not give them).
            "NaturalPositionShortString", "SecondaryPositionString", "Footedness.PreferredFootString", "Footedness.LeftFootednessString", "Footedness.RightFootednessString",
        };

        private static Spec InjuryRow() => new Spec()
            .Value("InjuryDescription", "InjuryDurationDays", "InjuryDurationShort", "InjuryDuration", "InjuryDate", "IsActive", "Date", "DisplayString");

        public static readonly Spec InjuryHistoryFallback = new Spec().List(PlayerInjuryHistory, InjuryRow(), 24);
        public static readonly ListSpec FixtureCompetitionHistory = new ListSpec
        {
            Path = "Competition", Key = CompetitionHistory, MaxItems = 1,
            Item = new Spec().Context("Competition", Spec.Self)
                .List("History", new Spec { CompetitionHistoryEntry = true }.Value("Year"), 180, CompetitionHistory),
        };

        /// <summary>Context values the game's fixtures screen passes for the whole current season
        /// (verified: returns played and future fixtures of all competitions).</summary>
        public static Spec FixtureContexts(Spec spec) => spec
            .Context("PreviousAmount", -1).Context("FutureAmount", -1)
            .Context("FixturePadding", false).Context("YearIndex", 0);

        /// <summary>Small first read: what season is it?</summary>
        public static Spec BuildHeader() => new Spec().Value(
            "CurrentGameDate", "CurrentGameYear", Team + ".Name", Division + ".Name", Division + ".SeasonName");

        // ── Yagobi stats read (its own, lighter read, every few game days) ─────────
        public const string StatsPlayers = "StatsPlayers";
        public const string LeagueStatPrefix = "LeagueStat:";
        public const string LeagueStatPlayers = "LeagueStatPlayers";

        /// <summary>Season stats of each player, as the player profile's stats screen has them
        /// (property name, short key for the dashboard). Each is a small record: its number is
        /// in ".PropertyValue". Names checked against the game's property list (Nov 2026).</summary>
        public static readonly (string Property, string Key)[] PlayerStats =
        {
            ("ExpectedGoals", "xg"), ("NonPenaltyExpectedGoals", "npxg"), ("ExpectedAssists", "xa"),
            ("ShotAttempts", "shots"), ("ShotsOnTarget", "sot"), ("KeyPasses", "kp"), ("ChancesCreated", "cc"),
            ("PassAttempts", "pa"), ("PassCompleted", "pcmp"), ("PassCompletionPercentage", "pcp"), ("ProgressivePasses", "prog"),
            ("CrossAttempts", "cra"), ("CrossesCompleted", "crc"), ("DribblesMade", "drb"),
            ("TackleAttempts", "tka"), ("TackleCompleted", "tkc"), ("KeyTackles", "ktk"), ("Interceptions", "int"),
            ("PossessionWon", "pwon"), ("PossessionLost", "plost"), ("HeaderAttempts", "hda"), ("HeaderCompleted", "hdc"),
            ("Blocks", "blk"), ("Clearances", "clr"), ("DistanceRan", "dist"), ("SprintsPer90", "spr90"),
            ("FoulsMade", "fls"), ("FoulsAgainst", "fld"), ("YellowCards", "yc"), ("RedCards", "rc"), ("Offsides", "off"),
            ("GoalMistakes", "err"), ("CleanSheets", "cs"), ("TotalSaves", "sv"), ("TotalSavePercentage", "svp"),
            ("ExpectedGoalsPrevented", "xgp"), ("PenaltiesSaved", "psv"),
        };

        /// <summary>The league stats screen's categories (its "Type" context), as seen in the game.
        /// The game gives each one's title, so the dashboard shows them in the game's words.</summary>
        public static readonly int[] LeagueStatTypes = { 27, 1, 6, 7, 8, 9, 10, 11, 12, 17, 18, 30, 45, 52, 67, 127, 132, 139 };
        /// <summary>stat-types-v1: the fixed list plus the 득점/도움 types StatTypeProbe found under this FM build.</summary>
        public static System.Collections.Generic.IEnumerable<int> LeagueStatTypesNow => LeagueStatTypes.Concat(StatTypeProbe.Seed).Concat(StatTypeProbe.Extra).Distinct();   // stat-types-v2: + the known 득점/도움 ids

        /// <summary>The league's team stats screen: the categories seen on it (its "Type" context). Each gives
        /// every team's value, with the title in the game's words.</summary>
        public static readonly int[] TeamStatTypes = { 28, 34, 35, 100, 101, 24, 25, 49 };
        public const string TeamStatPrefix = "TeamStat:";
        public const string TeamStatTeams = "TeamStatTeams";
        public const string LeagueXg = "LeagueXg";
        public const string ShapeUse = "ShapeUse", ShapeIp = "ShapeIp", ShapeOop = "ShapeOop";
        // dh-goal-v1: FM 데이터 허브 › 골 기록 분석 + 상대한 포메이션 (names checked on the PC 12-22, datahub-1222/pc-result).
        public const string GoalHub = "GoalHub", GoalHubHuman = "GoalHubHuman", FacedIp = "FacedIp", FacedOop = "FacedOop";
        public static readonly string[] GoalHubTimes = { "OneToFifteenMinutes", "SixteenToThirtyMinutes", "ThirtyOneToFortyFiveMinutes", "FortySixToSixtyMinutes",
            "SixtyOneToSeventyFiveMinutes", "SeventySixToNinetyMinutes", "NinetyPlusMinutes" };
        public static readonly string[] GoalHubZones = { "LocationSixYardBox", "LocationPenaltyBoxNearSpot", "LocationPenaltyBoxLeftClose", "LocationPenaltyBoxRightClose",
            "LocationPenaltyBoxLeftCorner", "LocationPenaltyBoxRightCorner", "LocationOutsideBoxLeftCentral", "LocationOutsideBoxRightCentral", "LocationOutsideBoxFarFromGoal",
            "LocationOutsideBoxWideLeft", "LocationOutsideBoxWideRight", "LocationOutsideBoxLeftCornerFlag", "LocationOutsideBoxRightCornerFlag" };
        public static readonly string[] GoalHubAssist = { "AssistLocationInsideBox", "AssistLocationOutsideBoxCentral", "AssistLocationOutsideBoxLeft", "AssistLocationOutsideBoxRight", "AssistLocationOwnHalf" };
        public static readonly string[] GoalHubPosns = { "GoalKeeper", "DefenceLeft", "DefenceCentre", "DefenceRight", "WBLeft", "WBRight", "DefensiveMid", "MidfieldLeft", "MidfieldCentre",
            "MidfieldRight", "AttackingMidfieldLeft", "AttackingMidfieldCentre", "AttackingMidfieldRight", "Striker" };

        // v5.18.5: every league team's own fixture list (as the team's Fixtures screen shows it), read only when the
        // table moved on since the last such read, so the table's last-5 column is exact for every team from the start.
        public const string LeagueFixStages = "LeagueFixStages", LeagueFixRows = "LeagueFixRows", LeagueFixTeam = "LeagueFixTeam", LeagueFixList = "LeagueFixList";

        public static Spec BuildStats(bool leagueFixtures = false)
        {
            var spec = new Spec().Value("CurrentGameDate", Team + ".Name", Division + ".Name");
            if (leagueFixtures)
            {
                spec.Value("GameName", "GameStartDate", Division + ".SeasonName", "IsDuringMatch", "IsViewingMatch");
                var fx = new Spec().Value("FixtureDate", "Competition.Name", "Competition.IsFriendly", "HomeTeam.Name", "AwayTeam.Name",
                    "HomeScore", "AwayScore", "HasResult", "IsPlayOffs", "IsLiveMatch");
                var teamFx = FixtureContexts(new Spec()).Context("team", Spec.Self).List("FixtureList", fx, 80, LeagueFixList);
                spec.List(Division + ".CurrentStages", new Spec().Context("LeagueTableType", 0)
                    .List("LeagueTable", new Spec().Value("Team.Name", "LeagueGamesPlayed").Object("Team", teamFx, LeagueFixTeam), 30, LeagueFixRows), 3, LeagueFixStages);
            }
            spec.List(Team + ".Players", new Spec { PlayerPath = "" }.Value("Name", "ClubAppearancesThisSeason")
                .Value(PlayerStats.Select(s => s.Property + ".PropertyValue").ToArray()), 70, StatsPlayers);
            var row = new Spec { PlayerPath = "Player" }.Value("Player.Name", "Team.Name", "Team.Club.UniqueId", "StatValue", "StatValueFloat", "Position");
            foreach (int type in LeagueStatTypesNow)   // stat-types-v1
                spec.Object(Division, new Spec().Context("Type", type).Context("Stage", 0)
                    .Value("PlayerStats.StatValueHeader", "PlayerStats.StatValueHeaderLong")
                    .List("PlayerStats.Players", row, 30, LeagueStatPlayers), LeagueStatPrefix + type);
            var teamRow = new Spec().Value("Team.Name", "Team.Club.UniqueId", "TablePosition", "StatValue", "StatValue.DisplayValue",
                "ContextStatValue1", "ContextStatValue1.DisplayValue", "ContextStatValue2", "ContextStatValue2.DisplayValue");
            foreach (int type in TeamStatTypes)
                spec.Object(Division, new Spec().Context("Type", type).Context("Stage", 0)
                    .Value("TeamStats.StatValueHeader", "TeamStats.ContextStatValueHeader1", "TeamStats.ContextStatValueHeader2")
                    .List("TeamStats.Teams", teamRow, 30, TeamStatTeams), TeamStatPrefix + type);
            // dh-xg-v1 (FM 데이터 허브 › xG 표): every league team's real vs expected goals for / against / points, the numbers
            // FM's own xG table shows. Optional: rows the game does not answer just leave d.stats.xg out (the card stays as it was).
            spec.List(Division + ".XGStats", new Spec().Value("Team.Name", "Team.Club.UniqueId", "Position", "XGPosition",
                "XGGoals.ActualValue", "XGGoals.EstimatedValue", "XGGoalsAgainst.ActualValue", "XGGoalsAgainst.EstimatedValue",
                "XGPoints.ActualValue", "XGPoints.EstimatedValue"), 30, LeagueXg);
            // shape-use-v1 (FM 데이터 허브 › 사용한 포메이션, jacob 12-08 '내가 쓰는 전술 vs 다른 전술'): our own shapes in and out of
            // possession with the minutes FM counted (in-match changes included) and the clear-cut chances made / allowed per shape.
            // Read with the weekly stats read only; the report context is our own team (the screen asks it that way).
            var shape = new Spec().Value("FormationType", "FormationStarted", "FormationTotalGames", "FormationUsedPercentage", "FormationUsedMinutes",
                "ChancesCreated", "FormationChancesFrequency");
            spec.Object(Team, new Spec().Context("team", Spec.Self).Context("TeamRequestingReport", Spec.Self)
                .List("ExpectedFormations.FormationsUsed.InPossessionFormations", shape, 10, ShapeIp)
                .List("ExpectedFormations.FormationsUsed.OutPossessionFormations", shape, 10, ShapeOop), ShapeUse);
            // dh-goal-v1 (jacob 12-22 FM 데이터 허브 화면: "쓸만한 거 + 더 업글"): FM's own count of how we score and concede — when
            // (7 bands), from where (13 shot zones), by what kind of shot, what kind of assist from where, by which position — and
            // the shapes we faced. Only the paths the PC test saw answer without the 데이터 허브 screens open (asking the others only
            // costs waiting frames). Part of this off-match stats read, never read in a match. Optional: no answer = no card.
            spec.Lists.Add(new ListSpec { Path = "GameCurrentManager", Key = GoalHubHuman, Item = new Spec { CaptureHuman = true }.Value("UniqueId"), MaxItems = 1 });
            var hub = new Spec().Context("team", Spec.Self).Context("human", Spec.Human).Context("TeamRequestingReport", Spec.Self).Context("IsTeamVisuals", true);
            var asDelivered = new Spec();
            foreach (var g in new[] { "GoalAnalysisScoring", "GoalAnalysisConceding" })
            {
                foreach (var t in GoalHubTimes) hub.Value(g + ".GoalTimes." + t);
                foreach (var z in GoalHubZones) hub.Value(g + ".ShotLocationPitch." + z + ".SubjectStatValue");
                hub.List(g + ".ShotTypeList", asDelivered, 12, g + ":How");
            }
            foreach (var a in new[] { "AssistAnalysisScoring", "AssistAnalysisConceding" })
            {
                foreach (var z in GoalHubAssist) hub.Value(a + ".AssistLocations." + z);
                hub.List(a + ".AssistTypeDataList", asDelivered, 12, a + ":How");
                hub.List(a + ".SummaryStrings", asDelivered, 4, a + ":Say");
            }
            foreach (var g in new[] { "AnalysisScoringPositions", "AnalysisConcedingPositions" })
                foreach (var ps in GoalHubPosns) hub.Value(g + "." + ps);
            hub.List("ExpectedFormations.FormationsFaced.InPossessionFormations", shape, 10, FacedIp)
               .List("ExpectedFormations.FormationsFaced.OutPossessionFormations", shape, 10, FacedOop);
            spec.Object(Team, hub, GoalHub);
            // The league's transfer window per club (Yagobi's transfer room). Optional: an empty list just hides it.
            spec.List(Division + ".TransfersTeamActivityList", new Spec().Value("Team.Name", "Team.Club.UniqueId",
                "TransferWindowIncomingCash", "TransferWindowOutgoingCash", "TransferWindowNetCash",
                "TransferWindowIncomingPlayers", "TransferWindowOutgoingPlayers",
                "TransferWindowBiggestSigningPerson.Name", "TransferWindowBiggestSigningCash",
                "TransferWindowBiggestSalePerson.Name", "TransferWindowBiggestSaleCash"), 30, LeagueTransfers);
            return spec;
        }

        /// <summary>
        /// During a match (Yagobi only): the league's live table and the latest scores of the other
        /// matches, as the game's own live table and scores screens show them. Small on purpose.
        /// </summary>
        /// <summary>v5.13.1: four values that say whether a match is on (asked every few seconds while a dashboard is open).</summary>
        public static Spec BuildMatchProbe() =>
            new Spec().Value("IsDuringMatch", "IsViewingMatch", Team + ".NextFixture.IsLiveMatch", Team + ".LastFixture.IsLiveMatch");

        /// <param name="table">v5.19.7: false = leave out the live league table and the other scores (Yagobi's 경기 중 성능 setting).</param>
        /// <param name="cup">ft-cup-v3 (PC 2bac4658: cup day 'scores seen max 0'): the league's LatestScoresFixtures is empty on a cup day,
        /// so the live match's own competition list is asked too, only while the league list came back empty.</param>
        public static Spec BuildLiveMatch(bool table = true, bool livep = true, bool cup = false, bool currentOnly = false)
        {
            // Like ShortPlans these plans are read-only. No mutable game data, bindings,
            // or dates. Build just the combinations requested by the main-thread reader.
            int slot = (table ? 1 : 0) | (livep ? 2 : 0) | (table && cup ? 4 : 0) | (currentOnly ? 8 : 0);
            return LivePlans[slot] ??= MakeLiveMatch(table, livep, cup, currentOnly);
        }

        private static readonly Spec[] LivePlans = new Spec[16];

        private static Spec MakeLiveMatch(bool table, bool livep, bool cup, bool currentOnly)
        {
            // Two waves of missing values at the general 240-frame deadline can occupy
            // this reader for seconds. Keep extra grace for the recovery/first plan.
            var spec = new Spec { TemporaryMatchGlobals = true, RequestFrames = currentOnly ? 12 : 32 }
                .Value("CurrentGameDate", Team + ".Name", Division + ".Name", "IsDuringMatch", "IsViewingMatch", "MatchTime");
            var row = new Spec().Value("Team.Name", "Team.Club.UniqueId", "TablePosition", "LeagueGamesPlayed", "LeagueGamesWon", "LeagueGamesDrawn",
                "LeagueGamesLost", "LeagueGoalsFor", "LeagueGoalsAgainst", "LeaguePoints", "LeagueTableArrowState", "IsRisingUpTable", "IsFallingDownTable");
            if (table) spec.List(Division + ".CurrentLiveTableStages", new Spec().Context("LeagueTableType", 0).Value("IsLeagueStage")
                .List("LeagueTable", row, 40, LeagueTable), 4, LiveStages);
            if (table) spec.List(Division + ".LatestScoresFixtures", new Spec().Value("HomeTeam.Name", "AwayTeam.Name", "HomeTeam.Club.UniqueId", "AwayTeam.Club.UniqueId",
                "HomeScore", "AwayScore", "HasResult", "IsLiveMatch", "LatestScoreTime", "KickoffTime"), 16, LiveScores);
            if (table && cup) spec.List(Team + ".NextFixture.Competition.LatestScoresFixtures", new Spec().Value("HomeTeam.Name", "AwayTeam.Name", "HomeTeam.Club.UniqueId", "AwayTeam.Club.UniqueId",
                "HomeScore", "AwayScore", "HasResult", "IsLiveMatch", "LatestScoreTime", "KickoffTime"), 16, LiveScoresCup);
            // v5.13: our own match as the game's match-stats screens show it (the live one is whichever of the two is live).
            // v5.13.1 (seen in the real game): while our match is played, the next fixture has no stats yet; the match on
            // screen is the game's "CurrentViewedFixture" (and the clock is the root "MatchTime").
            var matchVals = new Spec().Value(MatchLiveValues);
            spec.Global("Match", MatchSide(matchVals, true, MatchStatsHome, MatchPlayersHome, ids: true), MatchView);
            spec.Global("Match", MatchAwaySide(ids: true), MatchView + MatchAwayKey);
            // v5.18: the benches. During play the match's player lists hold only the players who have played; the game's
            // own match screen lists the substitutes from the pre-match line-up with "ShowingSubs" (seen in the probe tree).
            var bench = new Spec().Context("ShowingSubs", true).Value(MatchBenchValues);
            spec.Global("Match", new Spec().Context("ShowingSubs", true)
                .List("MatchHomePrematchLineup", bench, 14, MatchBenchHome)
                .List("MatchAwayPrematchLineup", bench, 14, MatchBenchAway), MatchView + MatchBench);
            // cond-live-v4 (PC 222 R3: the stats rows' Player.Condition stays at the kick-off value for the whole first match after a load,
            // and the player lists asked beside the fixture's stats answered 0 rows): the match's own player lists straight off the match
            // (FM.UI.MatchReference: MatchPlayers / MatchHome|AwayTeamPlayers → MatchPlayerReference, whose Condition is the live one the
            // match tactics screen shows). Whichever answers is used; the read log shows the counts and one row.
            var mp = new Spec().Value(MatchLivePMan);   // cond-live-v5 (PC cond5: each row is a wrapper whose .Player is the MatchPlayerReference)
            // cond-live-v7 (PC 6.0.16 kit: with the team lists only, livep 0/24/24 hit 0 — the R5 hits came from MatchPlayers; the team
            // lists' rows answer no name): only the both-teams list, 4 values a row.
            // read-diet-v1 (6.0.16 PC: 'full' 4.6–5.0 → 5.3–7.6 ms/s, this list is the added part): asked only on every other full read
            // (LiveMatch.WantLiveP, ≥25 s apart); the reads in between lay the last values over the men (LiveMatch.CondCache).
            if (livep) spec.Global("Match", new Spec()
                .List("MatchPlayers", mp, 48, MatchLiveAll), MatchView + MatchLiveP);
            // Only while a fresh, identified Match view is supplying both sides.
            // Keep both incident lists here to reconcile VAR, cards and substitutions.
            if (currentOnly) return spec;
            spec.Object(Team + ".NextFixture", MatchDetail(), MatchNext);
            spec.Object(Team + ".NextFixture", MatchAwaySide(), MatchNext + MatchAwayKey);
            spec.Object(Team + ".LastFixture", MatchDetail(), MatchLast);
            spec.Object(Team + ".LastFixture", MatchLastAwaySide(), MatchLast + MatchAwayKey);
            return spec;
        }

        /// <summary>v5.13.1: the running match itself (the object the game's match screen shows): clock, score, what is on screen.</summary>
        public static readonly string[] MatchLiveValues =
        {
            "FixtureDate", "Competition.Name", "StageName", "HomeTeam.Name", "AwayTeam.Name", "HomeTeam.Club.UniqueId", "AwayTeam.Club.UniqueId",
            "HomeScore", "AwayScore", "HomeTeamWon", "AwayTeamWon", "HasResult", "IsLiveMatch", "LatestScoreTime", "KickoffTime", "Attendance", "GoalscorersString",
            "PlayerOfTheMatch.Name", "PlayerOfTheMatchRating",
            "MatchTime", "MatchTimeInMinutes", "MatchTimeWithoutAddedTime", "MatchPlaybackTime", "MatchInjuryTime", "AddedTime", "MatchStatePeriod",
            "MatchHomeScore", "MatchAwayScore", "MatchScore", "MatchIsLive", "MatchHomeTeamName", "MatchAwayTeamName",
            "IsInOverview", "MatchHighlightVisibility", "MatchIsInReplay", "IsPlaying", "MatchIsCommentaryOnly", "MatchEventBannerVisibility",
            "MatchCurrentTimeSlice", "MatchMaximumTimeSlice", "IsManaging", "IsSpectating",
            "HomePossession", "AwayPossession", "HomeShots", "AwayShots", "HomeShotsOnTarget", "AwayShotsOnTarget",
            "HomeExpectedGoals", "AwayExpectedGoals", "HomeCorners", "AwayCorners", "HomeFouls", "AwayFouls",
        };

        /// <summary>
        /// v5.13.1: the one-second look at the running match: clock, score, what is on screen and the team numbers.
        /// Ratings and condition remain on their own cadence. Incident rows ride a score-change tick only.
        /// </summary>
        public static Spec BuildMatchTick(bool players = false, bool cond = true, bool incidents = false)
        {
            int slot = (players ? cond ? 2 : 1 : 0) + (incidents ? 3 : 0);
            return ShortPlans.Ticks[slot] ??= MakeTick(players, cond, incidents);
        }

        // Shared read-only query plans. No results, FM object references or clocks belong here.
        private static class ShortPlans
        {
            internal static readonly Spec[] Ticks = new Spec[6];
            internal static readonly Spec Flags = MakeFlags();
        }

        private static Spec MakeTick(bool players, bool cond, bool incidents)
        {
            var spec = new Spec { RequestFrames = 12, ShortMatchRead = true }
            .Global("Match", new Spec().Context("isHomeTeam", true).Value("FixtureDate", "HomeTeam.Name", "AwayTeam.Name", "HasResult", "IsLiveMatch",
                "MatchIsLive", "MatchTime", "MatchHomeScore", "MatchAwayScore", "HomeScore", "AwayScore", "MatchStatePeriod",
                "IsInOverview", "MatchHighlightVisibility", "MatchIsInReplay", "IsPlaying", "MatchIsCommentaryOnly", "MatchEventBannerVisibility", "Stats"), MatchView)
            .Global("Match", new Spec().Context("isHomeTeam", false).Value("HasResult", "Stats"), MatchView + MatchAwayKey);
            if (incidents)
            {
                AddIncidents(spec.Globals[0].Item, true, MatchPlayersHome);
                AddIncidents(spec.Globals[1].Item, false, MatchPlayersAway);
            }
            // pp-fast-v1 (jacob 12-13 23:22 KST: the 선수 기록 판 ran up to 15 s behind FM's own bar · '부담이 안가는 한에서 최대한 자주'): every few
            // ticks (LiveMatch.WantTickPlayers) the men on the pitch with their rating only (2 values a row) and FM's both-teams match list with
            // the live condition only. The full read no longer asks that list for the condition (it keeps it for the body word, ≥30 s apart).
            if (players)
                spec.Global("Match", new Spec().Context("isHomeTeam", true).List("PlayerMatchStatsOnPitch", new Spec().Context("isHomeTeam", true).Value(TickManValues), 14, TickMen), MatchView + TickHome)
                    .Global("Match", new Spec().Context("isHomeTeam", false).List("PlayerMatchStatsOnPitch", new Spec().Context("isHomeTeam", false).Value(TickManValues), 14, TickMen), MatchView + TickAway);
            if (players && cond)   // Fable r2: the 48-row condition list every other players tick (10 s)
                spec.Global("Match", new Spec().List("MatchPlayers", new Spec().Value(TickCondValues), 48, MatchLiveAll), MatchView + TickCond);
            return spec;
        }
        public static readonly string[] TickManValues = { "Player.Name", "TotalRating" };
        public static readonly string[] TickCondValues = { "Player.Person.Name", "Player.Condition" };
        public const string TickHome = ".TkH", TickAway = ".TkA", TickCond = ".TkC", TickMen = "Men";

        /// <summary>v5.18.6: the match screen's flags alone, read five times a second for the FM/Yagobi window switch.</summary>
        public static Spec BuildMatchFlags() => ShortPlans.Flags;
        private static Spec MakeFlags() => new Spec { RequestFrames = 8, ShortMatchRead = true }
            .Global("Match", new Spec().Context("isHomeTeam", true).Value("MatchTime", "IsInOverview", "MatchHighlightVisibility",
                "MatchIsInReplay", "IsPlaying", "MatchIsCommentaryOnly", "MatchEventBannerVisibility", "MatchCurrentTimeSlice", "MatchMaximumTimeSlice",
                "MatchHomeScore", "MatchAwayScore", "MatchStatePeriod", "FixtureDate", "HomeTeam.Name", "AwayTeam.Name"), MatchFlags);   // goal-now-v2: the score rides along, so a goal is caught within one flags read
        public const string MatchFlags = "MatchFlags";

        public const string MatchNext = "MatchNext", MatchLast = "MatchLast", MatchView = "MatchView";
        /// <summary>v5.18: the match's substitutes (see BuildLiveMatch). Each item is the game's line-up row: Person and Player (the match player).</summary>
        public const string MatchBench = ".Bench", MatchBenchHome = "BenchHome", MatchBenchAway = "BenchAway";
        public static readonly string[] MatchBenchValues =
        {
            "Person.Name", "Player.SquadNumber", "Player.ConditionString", "Player.Condition", "Player.Sharpness", "Player.MatchWasSubbedOn",
        };
        /// <summary>v5.15 training: our team with its training (key Training), its players (TrainingPlayers),
        /// this week's days (TrainingWeek) and the week's best and worst trainers.</summary>
        public const string TrainingHuman = "TrainingHuman";
        public const string Training = "Training", TrainingPlayers = "TrainingPlayers", TrainingWeek = "TrainingWeek",
            TrainingBest = "TrainingBest", TrainingWorst = "TrainingWorst",
            TrainingYouth1 = "TrainingYouth1", TrainingYouth2 = "TrainingYouth2";

        /// <summary>Per player, everything the training, squad and medical screens show (no hidden values: the reader
        /// skips any name HiddenValues marks). Paths the game does not know stay empty.</summary>
        public static readonly string[] TrainingPlayerValues =
        {
            "Name", "Age", "UniqueId",
            "PlayerTraining.TrainingRating", "PlayerTraining.Load", "PlayerTraining.LoadDetail", "PlayerTraining.Workload",
            "PlayerTraining.RecentChanges", "PlayerTraining.ImprovementOverall", "PlayerTraining.IsTrainingWeakerFoot",
            "PlayerTraining.TrainingPosition.NewPositionString", "PlayerTraining.TrainingPosition.NewPositionAndRole",
            "PlayerTraining.AdditionalFocus.IndividualTrainingType.Name",
            "PlayerTraining.TrainingIntensityOrRest.IndividualTrainingIntensity", "PlayerTraining.TrainingIntensityOrRest.RestDaysRemaining",
            "PlayerTraining.ProgressReport.ProgressionSummary",
            "Sharpness", "SharpnessStatusDescription", "Fatigue", "MatchLoad", "MatchLoadDescription", "MatchWorkload",
            "Morale", "MoraleString", "MentoringEffect",
            "HomeGrownStatusText", "HomeGrownDueDateString", "PlayerClubsTrainedAtProgress",
            "IsInjured", "InjuryPreventingTraining", "CurrentInjury.InjuryDescription", "CurrentInjury.InjuryReturnDays",
            "CurrentInjury.InjuryReturnMinutesRecommendedForNextMatch", "LastInjury.InjuryReturnMinutesRecommendedForNextMatch",
            "IsOnHoliday", "InternationalReturnDate",
            // Diagnostic for the planned write test (read only): what the game's own focus dropdown carries.
            "PlayerTraining.AdditionalFocus.CanEdit", "PlayerTraining.AdditionalFocus.HumanControlled", "PlayerTraining.AdditionalFocus.Available",
            "PlayerTraining.AdditionalFocus.EventData", "PlayerTraining.AdditionalFocus.UnavailableReason", "PlayerTraining.AdditionalFocus.PossibleIndividualTrainingTypes",
            "PlayerTraining.TrainingPosition.CanEdit", "PlayerTraining.TrainingPosition.HumanControlled", "PlayerTraining.TrainingPosition.EventData",
            "PlayerTraining.CanTrainWeakerFoot", "PlayerTraining.IndividualTrainingAdditionalFocusList",
        };

        public const string TrainingFocusRows = "FocusRows";

        /// <summary>One player's training values; with a write waiting, also the focus dropdown's rows to pick from.</summary>
        private static Spec TrainingPlayerSpec()
        {
            var player = new Spec { OwnerTeamContext = true }.Value(TrainingPlayerValues);
            if (TrainingWrite.HasPending)
                player.Value("PlayerTraining.AdditionalFocus.IndividualTrainingTypeRow")
                    .List("PlayerTraining.IndividualTrainingAdditionalFocusList", new Spec { KeepPayload = true }.Value("RowData.DisplayValue"), 30, TrainingFocusRows);
            return player;
        }

        /// <summary>v5.15: the training read, under our team with the "team" and "human" contexts the training screen passes.</summary>
        public static void AddTraining(Spec spec)
        {
            var day = new Spec().Value("DayOfTheWeek", "FMCCurrentDayTrainingType", "IsCurrentDay", "HasDayPassed", "OppositionTeam.Name");
            var rated = new Spec().Value("TrainingPerson.Name", "TrainingPerson.UniqueId", "TrainingRatingAndColour.TrainingRating");
            // The "human" context the training properties want is the manager (a person), not the team:
            // read him first of all lists so the training objects below find him.
            spec.Lists.Insert(0, new ListSpec { Path = "GameCurrentManager", Key = TrainingHuman, Item = new Spec { CaptureHuman = true }.Value("UniqueId"), MaxItems = 1 });
            spec.Object(Team, new Spec().Context("team", Spec.Self).Context("human", Spec.Human).Context("Number", 5)
                .Value("Name", "CanViewTraining", "TeamTraining.AverageTrainingRating", "TeamTraining.LastWeekTrainingCategoryName",
                    "TeamTraining.LastWeekTrainingTemplateName", "TeamTraining.CurrentWeekTraining",
                    "TeamTraining.IndividualTrainingOverview.PlayerImprovementCount",
                    "TeamTraining.IndividualTrainingOverview.PlayerRegressionCount", "SquadRegistrationRulesCompliance")
                .List("Players", TrainingPlayerSpec(), 60, TrainingPlayers)
                .List("TeamTraining.FMCTrainingCurrentWeekTraining", day, 7, TrainingWeek)
                .List("TeamTraining.TrainingBestRatings", rated, 5, TrainingBest)
                .List("TeamTraining.TrainingWorstRatings", rated, 5, TrainingWorst), Training);
            // The youth teams' players too, for the youth individual-training rules (each under its own team).
            foreach (var (path, key) in new[] { (Club + ".HighestLevelYouthTeam", TrainingYouth1), (Club + ".SecondHighestLevelYouthTeam", TrainingYouth2) })
                spec.Object(path, new Spec().Context("team", Spec.Self).Context("human", Spec.Human).Value("Name")
                    .List("Players", TrainingPlayerSpec(), 45, TrainingPlayers), key);
        }
        public const string MatchStatsHome = "MatchStatsHome", MatchStatsAway = "MatchStatsAway";
        public const string MatchPlayersHome = "MatchPlayersHome", MatchPlayersAway = "MatchPlayersAway";

        /// <summary>v5.13: the team numbers of one match (the game's own match stats; all visible on its screens).</summary>
        public static readonly string[] MatchTeamStats =
        {
            "TotalPossession", "TotalShots", "ShotsOnTarget", "ExpectedGoals", "PassAttempts", "PassCompleted", "PassCompletionPercentage",
            "Corners", "FoulsMade", "Offsides", "YellowCards", "RedCards", "ChancesCreated", "ShotHitWoodwork", "ShotsBlockedDefending",
            "TackleAttempts", "TackleCompleted", "CrossAttempts", "CrossesCompleted", "FinalThirdPasses", "ProgressivePasses",
            "LongShots", "DistanceRan", "AverageRatingFloat",
        };

        /// <summary>v5.13: one player's numbers in one match.</summary>
        public static readonly string[] MatchPlayerStats =
        {
            "Player.Name", "SquadNumber", "TotalRating", "Goals", "Assists", "ShotAttempts", "ShotsOnTarget", "ExpectedGoals", "ExpectedAssists",
            "PassAttempts", "PassCompleted", "KeyPasses", "DribblesMade", "TackleCompleted", "Interceptions", "PossessionLost",
            "DistanceRan", "FoulsMade", "YellowCardedInMatch", "RedCardedInMatch", "TotalSaves",
            // The condition the game shows the manager (the percentage on the tactics screen), for the substitution hints.
            "Player.Condition", "Player.ConditionString",
            // (cond-live-v2 asked 8 more condition names here; on FM 27.2 none answered (PC 222 cond log), so v6 dropped them: the live value
            // comes from the match's own team lists, see BuildLiveMatch.)
            // v5.14.2: when a player came on or went off (asked under the names the game may use; an unanswered one is dropped).
        };

        /// <summary>v5.14.2: the game's own list of what happened in a match (goals with scorer and assist, cards, substitutions).</summary>
        public static readonly string[] MatchIncident = { "IncidentType", "TimeString", "MatchTimeSlice", "Player.Name", "Player2.Name" };
        public static readonly string[] MatchSquadMan = { "Player.Name", "Person.Name", "DisplayString", "IsSub",
            "BodyLanguage.InteractionBodyLanguageString",   // cond-live-v3: minutes on/off and the level/change never answered (365e52d1) → not asked
            // cond-live-v1 (jacob 12-12 PC: 체력 barely moved, 컨디션 always empty): the match's own player row (MatchPlayerReference) has the condition the
            // match tactics screen shows, live, plus morale and the game's one-word performance; the Player object's Condition is the slower squad value
            "Condition", "ConditionString", "Morale", "Performance" };
        public const string MatchSquad = ".Sq";
        public static readonly string[] MatchLivePMan = { "Player.Person.Name", "Player.Condition", "Player.Performance", "Player.BodyLanguage.InteractionBodyLanguageString",
            // body-probe-v1 (jacob 12-13 23:28 KST '컨디션은 다 보통인게맞나?': the column showed FM's one-word Performance, the body word never answered): two more places FM may keep it (the read log's livep row shows which answers)
            "BodyLanguage.InteractionBodyLanguageString", "Player.Person.BodyLanguage.InteractionBodyLanguageString" };
        public const string MatchLiveP = ".LiveP", MatchLiveAll = "All";
        public const string MatchIncidents = ".Inc", RivalsFierce = "RivalsFierce", RivalsOther = "RivalsOther";
        public static readonly string[] RivalNames = { "Name", "Team.Name", "TeamContainer.Name", "Club.Name", "DisplayString" };

        /// <summary>v5.13: more of a player's match numbers, for the per-position match score of the cards (kept only when above zero).</summary>
        public static readonly string[] MatchPlayerExtras =
        {
            "MatchTime", "Position", "Clearances", "AerialDuelsAttempted", "AerialDuelsCompleted", "ShotsBlockedDefending", "PossessionWon",
            "ProgressivePasses", "CrossAttempts", "CrossesCompleted", "ChancesCreated", "ClearCutChances", "Conceded", "GoalMistakes",
            "KeyTackles", "KeyHeaders", "Sprints", "OpenPlayFinalThirdPasses", "ShotHitWoodwork", "SavesHeld", "ShotsFaced", "FoulsAgainst",
            // v5.18.6: the value the player profile shows (the scouted range; our own players' value), for the XI values.
            "Player.ScoutedMinValue", "Player.ScoutedMaxValue", "Player.Value",
        };
        private static string[] MatchPlayerAll() { var all = new System.Collections.Generic.List<string>(MatchPlayerStats); all.AddRange(MatchPlayerExtras); return all.ToArray(); }

        /// <summary>v5.13: one of our fixtures with its match stats: both teams' totals and the players on the pitch.</summary>
        public static Spec MatchDetail()
        {
            // v5.13.1: "isHomeTeam" is a context of the FIXTURE's own properties (Stats, PlayerMatchStats...), so it has to sit
            // beside the fixture, not beside the answer. One fixture read per side (see MatchAwaySide).
            var spec = new Spec().Value("FixtureDate", "Competition.Name", "StageName", "HomeTeam.Name", "AwayTeam.Name",
                    "HomeTeam.Club.UniqueId", "AwayTeam.Club.UniqueId", "HomeScore", "AwayScore", "HomeTeamWon", "AwayTeamWon", "HasResult", "IsLiveMatch",
                    "LatestScoreTime", "KickoffTime", "Attendance", "GoalscorersString", "PlayerOfTheMatch.Name", "PlayerOfTheMatchRating",
                    // While the match is being played the fixture is the game's match object: its clock and running score.
                    "MatchTime", "MatchHomeScore", "MatchAwayScore", "MatchIsLive", "MatchTimeInMinutes", "MatchScore", "MatchStatePeriod",
                    // The fixture's own running totals (the numbers of the game's score bar), used when "Stats" is not there yet.
                    "HomePossession", "AwayPossession", "HomeShots", "AwayShots", "HomeShotsOnTarget", "AwayShotsOnTarget",
                    "HomeExpectedGoals", "AwayExpectedGoals", "HomeCorners", "AwayCorners", "HomeFouls", "AwayFouls",
                    // mgr-h2h-v1 (6.2 감독 맞대결): the two managers' names as the fixture screen shows them (null when the post is empty).
                    "HomeTeamManager.Name", "AwayTeamManager.Name");
            return MatchSide(spec, true, MatchStatsHome, MatchPlayersHome);
        }

        /// <summary>The away half of a fixture read with <see cref="MatchDetail"/> (same fixture, the other "isHomeTeam").</summary>
        public static Spec MatchAwaySide(bool ids = false) => MatchSide(new Spec().Value("HasResult"), false, MatchStatsAway, MatchPlayersAway, ids);
        /// <summary>
        /// v5.23.1 (idle QA 12-04): the last fixture's away half also names its fixture, so a half read alone can be matched
        /// with the home half of the SAME fixture (see LiveMatch.LastPair).
        /// </summary>
        public static Spec MatchLastAwaySide() => MatchSide(new Spec().Value("HasResult", "FixtureDate", "HomeTeam.Name", "AwayTeam.Name", "HomeScore", "AwayScore"), false, MatchStatsAway, MatchPlayersAway);
        /// <summary>v5.23.1: the last fixture alone, both halves (asked again a few seconds later when a read brought only one half).</summary>
        public static Spec BuildLastFixture() => new Spec()
            .Object(Team + ".LastFixture", MatchDetail(), MatchLast)
            .Object(Team + ".LastFixture", MatchLastAwaySide(), MatchLast + MatchAwayKey);

        /// <summary>Suffix of the list key that holds every player of the match (not only those on the pitch at the end).</summary>
        public const string MatchPlayersFull = ".All", MatchAwayKey = ".Away";

        private static Spec MatchSide(Spec spec, bool home, string statsKey, string playersKey, bool ids = false)
        {
            string person = ids ? "Player" : null;   // pair-face-v1: who the men of the running match are, for the opponents' photos
            spec.Context("isHomeTeam", home)
                // "Stats" is one small record (name -> number) handed over in one piece: asked for as a value, the reader
                // flattens it into "Stats.TotalShots" and so on (seen in the real game: it cannot be listed).
                .Value("Stats")
                .List("PlayerMatchStatsOnPitch", new Spec { PlayerPath = person }.Context("isHomeTeam", home).Value(MatchPlayerAll()), 14, playersKey)
                .List("PlayerMatchStats", new Spec { PlayerPath = person }.Context("isHomeTeam", home).Value(MatchPlayerAll()), 24, playersKey + MatchPlayersFull);
            return AddIncidents(spec, home, playersKey);
        }

        private static Spec AddIncidents(Spec spec, bool home, string playersKey)
        {
            return spec
                // The match's events. ("TeamIncidents" and the match's own player lists were tried in the real game: the first is
                // always empty and the second has no minutes on/off or body language; the player list is asked again below for its live condition.)
                .Context("ShowAllEventTypes", true)
                .List(home ? "IncidentsHomeTeam" : "IncidentsAwayTeam", new Spec().Context("ShowAllEventTypes", true).Value(MatchIncident), 40, playersKey + MatchIncidents + "2");
        }

        /// <param name="seasonYear">Calendar year the season started in (the game's "Year" context).</param>
        /// <summary>v5.2 / v5.12: one scouted player row (all visible in the game; hidden values never).</summary>
        private static Spec ScoutRow() => new Spec { PlayerPath = "" }.Value("Name", "Age", "BestPositionShortString", "BestRole", "Club.Name", "Club.UniqueId", "Nation.Name")
            .Value("ClubAppearancesThisSeason", "ClubGoalsThisSeason", "ClubAssistsThisSeason", "ClubAverageRatingThisSeason", "Minutes",
                "ClubStartsThisSeason", "StartingAppearances", "SubAppearances", "FullContract.EndDate", "FullContract.Wage", "Club.Division.Name")
            // next major ★ 팔로우: whether he is injured and for how long, as his profile shows it (3 values per row).
            .Value("IsInjured", "CurrentInjury.InjuryDescription", "CurrentInjury.InjuryReturnDays")
            .Value(YouthValues)
            .Value(PlayerAttributes.All.Select(name => "Attribute" + name + ".PropertyValue").ToArray())
            // capa-scout-v1 (jacob 12-09): CA/PA only when the person turned 🔍 CA/PA 보기 on (the reader skips these paths otherwise).
            .Value(HiddenValues.AbilityPaths);

        /// <summary>v5.19: a pool row: the scout row plus the scout's report line (the game's own text) and whether a scout is on him.</summary>
        private static Spec PooledRow() => ScoutRow().Value("ShortScoutRecommendation", "IsBeingScouted", "TransferValueRange.TransferValueRangeString");

        /// <summary>sc-stars-v1 (6.0.x, jacob 12-09 "추천선수 · 스카우팅 보고서 받은편지함에 들어오자나"): what FM's own scout report shows for a
        /// man our scouts recommend: the recommendation grade, how well we know him, and the report's ability star ranges (the stars on
        /// screen, a scout's opinion; never CA/PA). They need our team + the manager as contexts (OwnerTeamContext), so only rows under
        /// our Team (the scouts' focus pool) carry them. Raw values first; the page shows/scores them only after the PC probe.</summary>
        internal static readonly string[] ScoutStarValues = {
            "ScoutRecommendationGrade", "ScoutingKnowledgeLevel.ActualValue", "ScoutingKnowledgeLevel.MaxValue",
            // PROBE7 (PC 6.0.136): the 8 PlayerReportForContextTeam.*GradeInfo values (ShortString, StarRange) never came back → not
            // asked any more (Fable 3차: 120 focus men × 8 empty reads on every read)
        };
        private static Spec StarredRow() { var s = PooledRow().Value(ScoutStarValues); s.OwnerTeamContext = true; return s; }
        // v5.20: the value range as FM's search list shows it, for players without a scouted value (PC r58: 몸값 "–").

        public const string DeepRoot = "DeepRoot", DeepList = "DeepList";

        /// <summary>v5.20 AI 영입 추천 (path ②): only on request, the first n rows of FM's own 선수 데이터베이스 search
        /// (team + Type 1, as the screen asks), with the pool's visible values, and how many rows FM found in all.</summary>
        public static Spec BuildScoutDeep(int n) => new Spec().Value("CurrentGameDate")
            .Object(Team, new Spec().Context("team", Spec.Self).Context("Type", 1)
                .Value("Manager.HumanPersonSearch.PersonListCount", "Manager.HumanPersonSearch.PersonCount")
                .List("Manager.HumanPersonSearch.PersonList", PooledRow(), n, DeepList), DeepRoot);

        // ── world-v1 🌍 전체 선수 훑기 (영입 AI): leagues first, then a few teams at a time ─────────────
        public const string WorldOwnNation = "WorldNation", WorldOwnNation2 = "WorldNation2", WorldOwnList = "WorldOwn", WorldOwnList2 = "WorldOwn2";
        public const string WorldCont = "WorldCont", WorldNations = "WorldNats", WorldLeagues = "WorldLg", WorldHuman = "WorldHuman";
        public const string WorldComp = "WorldC", WorldTeams = "WorldT", WorldStages = "WorldS", WorldTableTeam = "WorldTT", WorldPlayers = "WorldP";

        private static Spec WorldCompRow() => new Spec().Value("Name", "Reputation", "Nation.Name");

        /// <summary>world-v1: what leagues there are. Our country's divisions (asked with and without the "Gender" context the
        /// nation screen passes, whichever answers), and the top two leagues of every playable country of our continent.</summary>
        public static Spec BuildWorldComps(bool continent)
        {
            var spec = new Spec().Value("CurrentGameDate", Division + ".Name", Division + ".Reputation", Club + ".UniqueId");
            spec.Lists.Add(new ListSpec { Path = "GameCurrentManager", Key = WorldHuman, Item = new Spec { CaptureHuman = true }.Value("UniqueId"), MaxItems = 1 });
            spec.Object(Division + ".Nation", new Spec().Context("Gender", 0).Context("human", Spec.Human).Value("Name")
                .List("DivisionList", WorldCompRow(), 16, WorldOwnList), WorldOwnNation);
            spec.Object(Division + ".Nation", new Spec().Value("Name").List("DivisionList", WorldCompRow(), 16, WorldOwnList2), WorldOwnNation2);
            if (continent) spec.Object(Division + ".Nation.Continent", new Spec().Context("Gender", 0).Value("Name")
                .List("PlayableNations", new Spec().Context("Gender", 0).Context("human", Spec.Human).Value("Name")
                    .List("PlayableLeagues", WorldCompRow(), 2, WorldLeagues), 60, WorldNations), WorldCont);
            return spec;
        }

        /// <summary>world-v1: one player row of another club - only what every FM screen shows anybody (never attributes,
        /// never hidden values; scouted players keep their scouted values from the scouting pool).</summary>
        private static Spec WorldRow(bool attrs) => attrs ? WorldRow(false).Value(PlayerAttributes.All.Select(name => "Attribute" + name + ".PropertyValue").ToArray()) : new Spec { PlayerPath = "" }.Value("Name", "Age", "BestPositionShortString", "Club.Name", "Club.UniqueId",
            "Nation.Name", "ClubAppearancesThisSeason", "ClubStartsThisSeason", "StartingAppearances", "SubAppearances", "ClubGoalsThisSeason", "ClubAssistsThisSeason",
            "ClubAverageRatingThisSeason", "Minutes", "FullContract.EndDate", "FullContract.Wage", "TransferValueRange.TransferValueRangeString", "IsInjured",
            // the top of the public value range FM shows (never TransferValueRange.SortValue = possibly the hidden exact value): score only
            "TransferValueRange.TransferValueRangeMaxValue",
            // sl-all-v1: on any of our 영입 명단 (FM's own tick; needs the manager as "human")
            "IsShortlisted")
            // stats-probe-v1 (GPT 6차 GK · CB · WB): the season numbers FM's player stats screen shows anybody, for role scores
            .Value(WorldStats.Select(s => s.Property + ".PropertyValue").ToArray())
            // capa-scout-v1: shown only when 🔍 CA/PA 보기 is on (skipped by the reader otherwise); never part of the walk's score.
            .Value(HiddenValues.AbilityPaths);
        /// <summary>stats-probe-v1: the few season numbers the 🌍 rows carry (a subset of <see cref="PlayerStats"/>).</summary>
        public static readonly (string Property, string Key)[] WorldStats =
        {
            ("TotalSaves", "sv"), ("TotalSavePercentage", "svp"), ("ExpectedGoalsPrevented", "xgp"), ("HeaderAttempts", "hda"), ("HeaderCompleted", "hdc"),
            ("TackleAttempts", "tka"), ("TackleCompleted", "tkc"), ("Interceptions", "int"), ("ProgressivePasses", "prog"), ("KeyPasses", "kp"), ("PossessionWon", "pwon"),
        };

        // world-attr-v1 (jacob 12-09 "검색하면 나오게 해서 플레이하는 사람이 더 많은데"): with FM's attribute masking off, the attributes are
        // what FM's own screens show for every player, so the walk reads them too (PropertyValue = the shown value: a number, a scouted
        // range "11-15", or nothing when masked — never the hidden one). ScoutWorld turns this off when a save shows almost none.
        private static Spec WorldTeam(bool attrs) => new Spec().Context("human", Spec.Human).Value("Name", "Club.UniqueId").List("Players", WorldRow(attrs), 70, WorldPlayers);

        // dlg-v1: keep the ordinary scout payload, switches and timing untouched. The league sampler
        // never constructs a scout row, even when the manager has opted in to extra scouting fields.
        internal static readonly (string Property, string Key)[] LeagueStats =
        {
            ("ExpectedGoals", "xg"), ("ShotAttempts", "shots"), ("ExpectedAssists", "xa"),
            ("KeyPasses", "kp"), ("ChancesCreated", "cc"), ("DribblesMade", "drb"),
            ("ProgressivePasses", "prog"), ("TackleCompleted", "tkc"), ("Interceptions", "int"),
            ("PassCompletionPercentage", "pcp"), ("HeaderCompleted", "hdc"),
            ("DistanceRan", "dist"), ("SprintsPer90", "spr90"), ("ShotsOnTarget", "sot"),
            ("FoulsAgainst", "fld"), ("YellowCards", "yc"), ("RedCards", "rc"),
            ("Blocks", "blk"), ("Clearances", "clr"), ("CleanSheets", "cs"),
            ("HeaderAttempts", "hda"), ("PossessionWon", "pwon"),
        };

        // dlg-cards-v1. Direct profile fields, unlike the stat records above.
        internal static readonly (string Property, string Key)[] LeagueFields =
        {
            ("Age", "age"), ("ClubGoalsThisSeason", "goals"), ("ClubAssistsThisSeason", "assists"),
            ("ClubAverageRatingThisSeason", "rating"), ("ClubAppearancesThisSeason", "apps"),
            ("ClubStartsThisSeason", "starts"),
        };

        private static Spec LeagueTeam() => new Spec().Context("human", Spec.Human).Value("Name", "Club.UniqueId")
            .List("Players", new Spec { PlayerPath = "" }.Value("Name", "BestPositionShortString", "Minutes",
                    "FullContract.EndDate", "Club.UniqueId")
                .Value(LeagueFields.Select(s => s.Property).ToArray())
                .Value(LeagueStats.Select(s => s.Property + ".PropertyValue").ToArray()), 70, WorldPlayers);

        private static Spec LeagueHeader() => new Spec().Value("CurrentGameDate", "GameName", "GameStartDate",
            Team + ".Name", Club + ".UniqueId", Division + ".Name", Division + ".SeasonName", "IsDuringMatch", "IsViewingMatch");

        // The daily gate reads table counters only. It also works with live refresh disabled.
        internal static Spec BuildLeagueCheck() => LeagueHeader()
            .List(Division + ".CurrentStages", new Spec().Context("LeagueTableType", 0)
                .List("LeagueTable", new Spec().Value("Team.Name", "LeagueGamesPlayed"), 40, LeagueTable), 12, Stages);

        /// <summary>world-v1: teams skip .. skip+take-1 of one league. kind "mine" = our own league (the path every read uses),
        /// "own" = our country's division a (Gender context when g = 1), "cont" = league b of continent country a.
        /// table = read the teams from the league table (for a league whose TeamList stays empty).</summary>
        public static Spec BuildWorldChunk(string kind, int a, int b, int g, int skip, int take, bool table, bool attrs = false, bool league = false)
        {
            var comp = league ? new Spec().Value("Name") : new Spec().Value("Name", "Reputation");
            var team = league ? LeagueTeam() : WorldTeam(attrs);
            if (table)
                comp.List("CurrentStages", new Spec().Context("LeagueTableType", 0)
                    .Chunk("LeagueTable", new Spec().Object("Team", team, WorldTableTeam), skip, take, WorldTeams), 1, WorldStages);
            else comp.Chunk("TeamList", team, skip, take, WorldTeams);
            var spec = league ? LeagueHeader() : new Spec().Value("CurrentGameDate");
            spec.Lists.Add(new ListSpec { Path = "GameCurrentManager", Key = WorldHuman, Item = new Spec { CaptureHuman = true }.Value("UniqueId"), MaxItems = 1 });
            if (kind == "mine") spec.Object(Division, comp, WorldComp);
            else if (kind == "own")
            {
                var nation = g == 1 ? new Spec().Context("Gender", 0).Context("human", Spec.Human) : new Spec();
                spec.Object(Division + ".Nation", nation.Chunk("DivisionList", comp, a, 1, WorldComp), WorldOwnNation);
            }
            else
            {
                var nation = new Spec().Context("Gender", 0).Context("human", Spec.Human).Chunk("PlayableLeagues", comp, b, 1, WorldComp);
                spec.Object(Division + ".Nation.Continent", new Spec().Context("Gender", 0).Chunk("PlayableNations", nation, a, 1, WorldNations), WorldCont);
            }
            return spec;
        }

        public static Spec Build(int seasonYear)
        {
            var spec = new Spec { CompetitionIdPath = Division, ClubArtworkId = true, SeasonYear = seasonYear }.Value(
                "CurrentGameDate", "GameName", "GameStartDate",
                Team + ".Name", Team + ".LongName", Team + ".LeaguePosition", Team + ".LeaguePositionString",
                Division + ".Name", Division + ".SeasonName",
                // The league's country, for the dashboard header (either path may be missing).
                Division + ".Nation.Name", Team + ".Nation.Name",

                Club + ".OverallBalance", Club + ".FinancialStatus",
                Club + ".TotalIncomeThisSeason", Club + ".TotalExpenditureThisSeason",
                Club + ".TotalIncomeLastSeason", Club + ".TotalExpenditureLastSeason",
                Club + ".CurrentWageSpending", Club + ".WageBudget", Club + ".CurrentWageSpendingWithText",
                Club + ".TotalIncomeThisSeasonTurnover", Club + ".ProjectionProfitLoss",
                // Budgets for Yagobi's money card and transfer room (a missing one stays empty).
                Club + ".TransferBudget", Club + ".OriginalTransferBudget", Club + ".TransferBudgetNextSeason",
                Club + ".RemainingWageBudget", Club + ".WageBudgetNextSeason", Club + ".TransferPolicy",
                Club + ".PlayersOutOnLoanCount", Club + ".TransferExpenditureThisSeason",

                Confidence + ".BoardConfidenceOverallString", Confidence + ".BoardMatchString",
                Confidence + ".BoardSquadConfidenceString", Confidence + ".BoardTransferConfidenceOverallSummaryText",
                Confidence + ".BoardVisionString",
                Confidence + ".SupporterConfidenceOverallString", Confidence + ".SupporterMatchString",
                Confidence + ".SupporterSquadConfidenceString", Confidence + ".SupporterTransferConfidenceOverallSummaryText",
                Confidence + ".SupporterVisionString",

                InjurySummary + ".MajorInjuryCount", InjurySummary + ".ModerateInjuryCount",
                InjurySummary + ".MinorInjuryCount", InjurySummary + ".SlightInjuryCount",

                // v5.0: youth intake, the youth teams' names and the crowd (a missing one stays empty).
                Club + ".DaysUntilYouthIntake", Club + ".AllFirstTeamYouthCandidatesCount",
                Club + ".YouthCandidatesPreview.IsValid", Club + ".YouthCandidatesPreview.Title",
                Club + ".YouthCandidatesPreview.YouthIntakeDescription", Club + ".YouthCandidatesPreview.YouthIntakeStatus",
                Club + ".HighestLevelYouthTeam.Name", Club + ".SecondHighestLevelYouthTeam.Name",
                Team + ".AverageAttendance", Club + ".AverageOrExpectedAttendance", Team + ".HappinessIssuesPlayerCount",
                Team + ".Captain.Name", Team + ".ViceCaptain.Name",
                // home-ground-v1 (PC probe 12-12: 구단 정보 binds Club.MainTeam.Stadium.*): the home ground for the 홈 구장 카드. Optional.
                Team + ".Stadium.Name", Team + ".Stadium.TotalCapacity", Team + ".Stadium.YearBuilt", Club + ".SeasonTicketHolders");

            spec.Object("GameCurrentManager", new Spec { AwardHistory = true }.Value("Name"), AwardManager);
            // rc-shape-v1 (jacob 12-10 '결산만 모드도 같이'): the season's main shapes in and out of possession as FM counted them
            // (FM 데이터 허브 › 사용한 포메이션, the same read as Yagobi's shape-use-v1), so the recap says it without the app. Optional.
            var shapeUse = new Spec().Value("FormationType", "FormationUsedPercentage", "FormationUsedMinutes", "FormationTotalGames");
            spec.Object(Team, new Spec().Context("team", Spec.Self).Context("TeamRequestingReport", Spec.Self)
                .List("ExpectedFormations.FormationsUsed.InPossessionFormations", shapeUse, 6, ShapeIp)
                .List("ExpectedFormations.FormationsUsed.OutPossessionFormations", shapeUse, 6, ShapeOop), ShapeUse);
            // v5.17.5: the game's own picks (visible on the competition's awards screens).
            var bestTeamPick = new Spec().Value("Player.Name", "Position", "PositionString", "Team.Name", "AverageRating", "Goals", "Appearances");
            spec.Object(Division + ".LatestTeamOfTheWeekAwardData", new Spec().Value("Name", "AwardPeriodString", "MediaNewsSubjectString")
                .List("SquadOfPlayers", bestTeamPick, 11, GameTotw), GameTotw);
            spec.List(Division + ".AwardList", new Spec().Value("Name", "AwardPeriodString").List("SquadOfPlayers", bestTeamPick, 11, GameAwardTeams), 30, GameAwardTeams);
            spec.Object(Team, new Spec { AwardHistory = true, SeasonHonours = true }.Value("Name"), AwardTeam);
            spec.List(Team + ".Players", new Spec { AwardHistory = true, PlayerPath = "", PlayerInjuryHistory = true }.Value(
                "Name", "Age", "ClubAppearancesThisSeason", "ClubGoalsThisSeason", "ClubAssistsThisSeason",
                "ClubAverageRatingThisSeason", "Minutes", "ClubStartsThisSeason", "StartingAppearances", "SubAppearances", InjuryHistory.PlayerSeasonCount,
                "FullContract.EndDate", "FullContract.Wage", "SquadNumber", "ClubJoinDate", "IsLoanIn", "OnLoanFrom.Name")
                .Value(YouthValues)
                .Value(PlayerAttributes.All.Select(name => "Attribute" + name + ".PropertyValue").ToArray())
                .Value(HiddenValues.AbilityPaths), 80, Players); // v5.17.5: read only when the person turned CA/PA on (the reader skips them otherwise)

            // v5.0: the youth teams (U18 / U21 or as the club names them), read like the first team.
            foreach (var (path, key) in new[] { (Club + ".HighestLevelYouthTeam.Players", YouthPlayers), (Club + ".SecondHighestLevelYouthTeam.Players", YouthPlayers2) })
                spec.List(path, new Spec { PlayerPath = "" }.Value(
                    "Name", "Age", "ClubAppearancesThisSeason", "ClubGoalsThisSeason", "ClubAssistsThisSeason",
                    "ClubAverageRatingThisSeason", "Minutes", "ClubStartsThisSeason", "StartingAppearances", "SubAppearances", "FullContract.EndDate")
                    .Value(YouthValues)
                    .Value(PlayerAttributes.Names.Select(name => "Attribute" + name + ".PropertyValue").ToArray()), 45, key);
            var youthFixture = new Spec().Value("FixtureDate", "Competition.Name", "HomeTeam.Name", "AwayTeam.Name", "HomeScore", "AwayScore",
                "HasResult", "IsLiveMatch", "StageName");
            foreach (var (path, key) in new[] { (Club + ".HighestLevelYouthTeam", YouthFixtures), (Club + ".SecondHighestLevelYouthTeam", YouthFixtures2) })
                spec.Object(path, FixtureContexts(new Spec()).Context("team", Spec.Self).Value("Name").List("FixtureList", youthFixture, 60, key), key);
            // v5.2: shortlisted players, to set beside our own prospects (attributes as far as they are scouted).
            // v5.12: also the season numbers, contract and scouted value, for the scouting desk (all visible in the game).
            var scout = ScoutRow();
            // v5.19.2: FM 27's 영입 명단 screen shows the manager's person search with team + Type = HumanShortlistSearchType
            // (0 on the probe; HumanSelectedShortlist is only the dropdown's choice). The 선수 데이터베이스 screen is Type 1.
            // The two older paths stay as fallbacks.
            spec.Object(Team, new Spec().Context("team", Spec.Self).Context("IsPlayerRecruitment", true).Context("Type", 0)
                .Value("Manager.HumanShortlistSearchType", "Manager.HumanShortlistPersonCount")
                .List("Manager.HumanPersonSearch.PersonList", scout, ShortlistMax, ShortlistCtx)
                // sl-all-v1: every 영입 명단 the manager keeps (name + count as FM's dropdown shows); the players of the lists not shown
                // on FM's screen come from the 🌍 walk's IsShortlisted flag (yagobi never switches FM's list)
                .List("Manager.HumanShortlists", new Spec().Value("DisplayString", "CountString", "Index", "IsDefault"), 30, ShortlistsAll), ShortlistRoot);
            spec.List("GameCurrentManager.HumanSelectedShortlist", scout, ShortlistMax, Shortlist);
            spec.List("GameCurrentManager.HumanSelectedShortlist.Players", scout, ShortlistMax, Shortlist2);
            // v5.19: the scouting pool. Same visible values as the shortlist, plus what the scout's report line says
            // (the game's own text; never used for Yagobi's scores) and whether a scout is on him now.
            var pooled = PooledRow();
            // v5.19.2: FM 27's 선수 데이터베이스 screen asks for the manager's person search with team + Type = 1 (the 영입 명단
            // screen uses another Type); without them the list came back empty. Only the first SearchMax rows, in FM's order.
            spec.Object(Team, new Spec().Context("team", Spec.Self).Context("Type", 1)
                .List("Manager.HumanPersonSearch.PersonList", pooled, SearchMax, SearchCtx), SearchRoot);
            spec.List("GameCurrentManager.HumanPersonSearch.PersonList", pooled, SearchMax, SearchList);
            spec.List("GameCurrentManager.ScoutingCentreActions.Players", pooled, ScoutedMax, ScoutedList);
            spec.Object(Team, new Spec().Context("team", Spec.Self)
                .List("Manager.ScoutingInfo.RecruitmentFocusesList", new Spec { OwnerTeamContext = true }.Value("UniqueId").List("RecommendedPlayerPool", StarredRow(), 15, ScoutFocusPool), 8, ScoutFocus), ScoutFocusRoot);
            // The manager's promises to players, and the dressing room's open issues.
            // v5.14.2: the club's rivals as the club screen lists them (for the coach's derby talk).
            spec.List(Club + ".FierceRivals", new Spec().Value(RivalNames), 12, RivalsFierce);
            spec.List(Club + ".Rivals", new Spec().Value(RivalNames), 16, RivalsOther);
            spec.List("GameCurrentManager.HumanPlayerPromises", new Spec().Value("InteractionPromiseTitle", "InteractionPromiseDescription",
                "InteractionPromiseDaysRemaining", "InteractionPromiseStatusText", "InteractionPromiseTimePassedPercentage",
                "InteractionPromiseOngoing", "TargetTitle", "EndDate"), 20, Promises);
            spec.List(Team + ".HappinessIssuesList", new Spec().Value("Description", "Player.Name", "SeverityString", "Severity",
                "PlayersAgreeingCount", "PlayersDisagreeingCount"), 20, HappinessIssues);

            // Fixture list of the whole season: the game's screen passes these context values.
            var fixture = new Spec { CompetitionIdPath = "Competition", FixtureFinal = true, FixtureLineup = true }.Value(
                "FixtureDate", "Competition.Name", "Competition.IsFriendly",
                "HomeTeam.Name", "AwayTeam.Name", "HomeTeam.Club.UniqueId", "AwayTeam.Club.UniqueId", "HomeScore", "AwayScore", "HasResult", "Result",
                "HomeTeamWon", "AwayTeamWon", "IsPlayOffs",
                "StageName", "IsSecondLeg", "AggregateHomeScore", "AggregateAwayScore", "Attendance", "IsLiveMatch",
                "PlayerOfTheMatch.Name");   // fj-mom-recap-v1: MOM 컬렉션 in the recap (same field the match report already reads)
            spec.Object(Team, FixtureContexts(new Spec()).Context("team", Spec.Self)
                .List("FixtureList", fixture, 120, Fixtures), Fixtures);
            // v5.13: the numbers of the match we played last, for the match report.
            spec.Object(Team + ".LastFixture", MatchDetail(), MatchLast);
            spec.Object(Team + ".LastFixture", MatchLastAwaySide(), MatchLast + MatchAwayKey);
            // v5.15: training, sharpness, workload, home-grown progress (the training read; empty values are fine).
            AddTraining(spec);
            // Pixel Town: this full read already captures GameCurrentManager in AddTraining.
            // Only the current club's display labels. No match flags, match tick or player fields.
            // pt-fac-v1: PC probe 12-17 (Birmingham test save) shows Club.TrainingFacilityRating / YouthFacilityRating {Description, Rating} bound
            // on 구단 > 시설 ('좋은 훈련 시설', '괜찮은 유소년 시설'). Only those two confirmed names; no CanViewFacilities, no DescriptionShort.
            spec.Object(Club, new Spec().Context("human", Spec.Human)
                .Value("TrainingFacilityRating.Description", "YouthFacilityRating.Description"), "PtClubFacilities");

            var tableRow = new Spec().Value(
                "Team.Name", "TablePosition", "LeagueGamesPlayed", "LeagueGamesWon", "LeagueGamesDrawn", "LeagueGamesLost",
                "LeagueGoalsFor", "LeagueGoalsAgainst", "LeagueGoalDifference", "LeaguePoints",
                "LeagueFate", "LeagueFate.Name", "LeagueFate.Description", "Team.DatabaseId", "Team.Club.UniqueId",
                // The team's recent results as the game's table shows them (TeamReference, seen in the probe of
                // 30 Nov 2026). Its format is checked against our own results before it is used.
                "Team.RecentFormValues",
                // Without the competition context the league form may come back empty: the all-competitions
                // form needs none (checked against our own results of every competition before use).
                "Team.RecentFormValuesAllComps");
            spec.List(Division + ".CurrentStages", new Spec()
                .Context("LeagueTableType", 0)
                .Value("IsLeagueStage")
                .List("LeagueTable", tableRow, 40, LeagueTable), 12, Stages);
            // Second source for the table: the stages of the given season. Right after the
            // last match the "current" stages can already belong to the next season.
            // (CompReference.AllStages needs the "Year" and "NextSeason" contexts.)
            // Its items are tree rows: the stage is under "RowData.Stage" and sub-stages (e.g. a
            // split league) are rows in "ChildList" (verified in game, 23 May 2027).
            var subStage = new Spec()
                .Context("LeagueTableType", 0)
                .List("RowData.Stage.LeagueTable", tableRow, 40, LeagueTable);
            var seasonStage = new Spec()
                .Context("LeagueTableType", 0)
                .List("RowData.Stage.LeagueTable", tableRow, 40, LeagueTable)
                .List("ChildList", subStage, 12, StageChildren);
            spec.Object(Division, new Spec { AwardHistory = true }
                .Context("Year", seasonYear).Context("NextSeason", false)
                .List("AllStages", seasonStage, 12, AllStages), AllStages);

            // The league's media prediction, as on League Table > Media Prediction. (The team's
            // own MediaExpectedPosition is not the pre-season prediction: at the end of the
            // season it showed the final position.)
            spec.List(Division + ".OddsLeagueTableList", new Spec().Value("Team.Name", "MediaExpectedPosition"), 40, MediaPredictions);

            // The club's transfers this season, as listed for its division.
            var transfer = new Spec { PlayerPath = "Player", TransferArtwork = true }
                .Value("Player.Name", "BuyingTeam.Name", "SellingTeam.Name", "Fee", "IsOnLoan", "Date");
            // v5.16: the departures also say where the player is now (for the legends hall and "where are they now").
            var departure = new Spec { PlayerPath = "Player", TransferArtwork = true }
                .Value("Player.Name", "BuyingTeam.Name", "SellingTeam.Name", "Fee", "IsOnLoan", "Date")
                .Value(TransferNowValues);
            spec.Object(Team, new Spec()
                .Context("team", Spec.Self).Context("Year", seasonYear).Context("TransferType", 0).Context("human", Spec.Human)
                .Value("Division.SeasonTransferInfo.SeasonTransfersNetSpend")
                .List(TransfersIn, departure, 80)
                .List(TransfersOut, departure, 80), Transfers);
            // v5.16: the departures of the seasons before (same list, earlier "Year"). An empty answer just leaves them out.
            for (int back = 1; back <= PastTransferYears && seasonYear > 1900; back++)
                spec.Object(Team, new Spec()
                    .Context("team", Spec.Self).Context("Year", seasonYear - back).Context("TransferType", 0).Context("human", Spec.Human)
                    .List(TransfersOut, departure, 50), PastTransfers + back);

            // Board objectives (setter 1 = board, type 0 = all), as on the club vision screen.
            spec.Object(Club, new Spec { AwardHistory = true, SeasonHonours = true }
                .Context("VisionObjectiveSetter", 1).Context("VisionObjectiveType", 0)
                .Context("VisionObjectiveYear", 0).Context("ViewID", 0)
                .Context("VisionIsUsingPerformanceData", true)
                .List("VisionObjectiveList", new Spec().Value("Competition.Name"), 40, Objectives), Objectives);

            var asDelivered = new Spec(); // small records or strings, read as they come
            spec.List(Club + ".FinanceBalanceHistory", asDelivered, 80, BalanceHistory);
            var financeItem = new Spec().Value("Name", "DisplayValue", "PropertyValue");
            spec.List(Club + ".IncomeBreakdownThisSeason", financeItem, 40, IncomeBreakdown);
            spec.List(Club + ".ExpenditureBreakdownThisSeason", financeItem, 40, ExpenditureBreakdown);
            // close-v1: a finished season is FM's "last season" once the next one has begun (weeks before its name changes).
            spec.List(Club + ".IncomeBreakdownLastSeason", financeItem, 40, IncomeBreakdown + "LastSeason");
            spec.List(Club + ".ExpenditureBreakdownLastSeason", financeItem, 40, ExpenditureBreakdown + "LastSeason");
            foreach (var who in new[] { "Board", "Supporter" })
            {
                spec.List(Confidence + "." + who + "FeedbackHighlights", asDelivered, 12, who + "Highlights");
                spec.List(Confidence + "." + who + "FeedbackCriticism", asDelivered, 12, who + "Criticism");
            }
            var injuryRow = InjuryRow().Value("Player.Name");
            injuryRow.PlayerPath = "Player";
            spec.List(InjurySummary + ".PastInjuries", injuryRow, 120, PastInjuries);
            spec.List(Team + ".CurrentInjuryList", injuryRow, 80, CurrentInjuries);
            ClubIdBook.AddTo(spec);   // recap-crest-past-v1: once per FM run and career

            return spec;
        }
    }
}
