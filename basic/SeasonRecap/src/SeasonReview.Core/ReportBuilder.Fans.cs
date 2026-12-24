using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // The supporters' corner: a mood gauge, trending words and a made-up community feed, all from
    // figures the report already has (results, table, players, transfers). The same season always
    // gives the same posts: the choices come from a seed of club and season, not the clock.
    internal sealed partial class ReportBuilder
    {
        private ReportSection FansSection()
        {
            var section = Section("fans");
            try { AddFanFeed(section); }
            catch (Exception) { /* optional page */ }
            if (section.Blocks.Count == 0) section.Add(new Note { Text = _s.Get("common.unavailable") });
            return section;
        }

        /// <summary>A stable 32-bit FNV-1a hash (string.GetHashCode changes from run to run).</summary>
        private static int StableSeed(string text)
        {
            unchecked
            {
                uint hash = 2166136261;
                foreach (char c in text ?? "") { hash ^= c; hash *= 16777619; }
                return (int)(hash & 0x7fffffff);
            }
        }

        private void AddFanFeed(ReportSection section)
        {
            if (_d.Total == null || _d.Total.Played < 5) return;
            var random = new Random(StableSeed((_d.Club ?? "") + "|" + (_d.Season ?? "") + "|" + (_d.Career ?? "")));
            string clubShort = (_d.Club ?? "").Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries).FirstOrDefault() ?? "";
            int? position = _d.LeaguePosition;
            int teams = _d.LeagueSize ?? 0;
            string zone = SeasonHistory.OwnZone(_d);
            bool champion = _d.Division != null && _d.ConfirmedTitles.Contains(_d.Division) || _d.SeasonComplete && position == 1;
            bool promoted = zone == "up" && !champion;
            bool relegated = zone == "down";
            int? fortress = null;
            try { fortress = FortressNow(); } catch (Exception) { }

            // ── Mood, 0 … 100 ──
            double mood = 50;
            if (position is int place && _d.MediaPrediction is int predicted) mood += Math.Max(-30, Math.Min(30, (predicted - place) * 4));
            else if (position is int alone && teams > 0) mood += 20 - 40.0 * (alone - 1) / Math.Max(1, teams - 1);
            if (champion) mood += 28;
            if (promoted) mood += 22;
            if (relegated) mood -= 35;
            mood += _d.ConfirmedTitles.Count(t => t != _d.Division) * 8;
            if (fortress is int fort) mood += (fort - 2) * 3;
            if (_d.Total.Played > 0) mood += (_d.Total.Won - _d.Total.Lost) * 30.0 / _d.Total.Played;
            int moodValue = (int)Math.Round(Math.Max(0, Math.Min(100, mood)));
            int moodLevel = moodValue >= 80 ? 4 : moodValue >= 62 ? 3 : moodValue >= 40 ? 2 : moodValue >= 22 ? 1 : 0;

            var feed = new FanFeed
            {
                Title = _s.Get("fans.title"),
                MoodTitle = _s.Get("fans.mood.title"),
                Mood = moodValue,
                MoodLevel = moodLevel,
                MoodLabel = _s.Get("fans.mood." + moodLevel),
                MoodText = _s.Format("fans.mood.text", ("score", N(moodValue))),
                TrendTitle = _s.Get("fans.trend"),
                FeedTitle = _s.Get("fans.feed"),
                HotLabel = _s.Get("fans.hot"),
                MoreLabel = _s.Get("fans.more"),
                Note = _s.Get("fans.note"),
            };
            // fan-tags-fit-v1: the web page's rule (app.js fansFit): angry fans do not boast, happy ones do not sour
            string offMood = moodValue < 40 ? "우승|트레블|더블|독주|승격|언더독|무패|연승|득점기계|영건|반등|공격축구|철벽수비|화력폭발|짠물수비|유스|계단식|단_1패|생존|반란|기적|친정"
                : moodValue >= 62 ? "강등|꼴찌|뒷심부족|부상병동|후유증|시동_지연|셀링클럽|버스_주차" : null;
            try { feed.Trends.AddRange(SeasonKeywords().Where(t => offMood == null || !System.Text.RegularExpressions.Regex.IsMatch(t, offMood)).Take(6)); } catch (Exception) { }

            // ── Posts: (key, tone, weight, args) ──
            var events = new List<(string Key, int Tone, int Weight, (string Name, object Value)[] Args)>();
            void Event(string key, int tone, int weight, params (string Name, object Value)[] args) => events.Add((key, tone, weight, args));
            var club = ("club", (object)(_d.Club ?? "?"));

            if (champion) Event("champion", 1, 100, club, ("division", _d.Division ?? "?"));
            else if (promoted) Event("promoted", 1, 95, club, ("division", _d.Division ?? "?"));
            else if (relegated) Event("relegated", -1, 95, club, ("division", _d.Division ?? "?"));
            else if (position is int at && teams > 0)
            {
                if (zone == "europe" || at <= 4) Event("europe", 1, 70, club, ("position", _s.Ordinal(at)));
                else if (at <= teams / 2) Event("tophalf", 1, 45, club, ("position", _s.Ordinal(at)));
                else if (at <= teams - 4) Event("mid", 0, 40, club, ("position", _s.Ordinal(at)));
                else Event("struggle", -1, 60, club, ("position", _s.Ordinal(at)));
            }
            foreach (var cup in _d.ConfirmedTitles.Where(t => t != _d.Division).Take(2))
                Event("cup", 1, 85, ("trophy", cup));
            if (position is int finished && _d.MediaPrediction is int expected && _d.SeasonComplete)
            {
                if (expected - finished >= 3) Event("beatpred", 1, 55, ("prediction", _s.Ordinal(expected)), ("position", _s.Ordinal(finished)));
                else if (finished - expected >= 3) Event("missedpred", -1, 55, ("prediction", _s.Ordinal(expected)), ("position", _s.Ordinal(finished)));
            }
            if (_d.PlayerOfTheSeason is { } pots) Event("mvp", 1, 75, ("player", pots.Name));
            var scorer = _d.Squad.Where(p => p.Goals >= 8).OrderByDescending(p => p.Goals).FirstOrDefault();
            if (scorer != null && (_d.PlayerOfTheSeason == null || scorer.Name != _d.PlayerOfTheSeason.Name))
                Event("scorer", 1, 65, ("player", scorer.Name), ("goals", N(scorer.Goals)));
            if (!_d.Unavailable.Contains("transfers"))
            {
                var verdicts = TransferVerdicts();
                var hit = verdicts.Where(v => v.Grade == 4).OrderByDescending(v => v.Deal.Fee).FirstOrDefault();
                if (hit != null) Event("hit", 1, 60, ("player", hit.Player.Name));
                var flop = verdicts.Where(v => v.Grade == 1 && !v.Deal.Loan && v.Deal.Fee > 0).OrderByDescending(v => v.Deal.Fee).FirstOrDefault();
                if (flop != null) Event("flop", -1, 70, ("player", flop.Player.Name), ("fee", Cash(flop.Deal.Fee)));
            }
            if (_d.BiggestWin is { } win && win.GoalsFor - win.GoalsAgainst >= 3)
                Event("bigwin", 1, 50, ("opponent", win.Opponent ?? "?"), ("score", win.GoalsFor + "-" + win.GoalsAgainst));
            if (_d.HeaviestDefeat is { } loss && loss.GoalsAgainst - loss.GoalsFor >= 3)
                Event("defeat", -1, 55, ("opponent", loss.Opponent ?? "?"), ("score", loss.GoalsFor + "-" + loss.GoalsAgainst));
            if (fortress is int grade)
            {
                if (grade >= 3) Event("fortresshi", 1, 40, ("grade", _s.Get("fortress.level." + grade)));
                else if (grade <= 1) Event("fortresslo", -1, 40, ("grade", _s.Get("fortress.level." + grade)));
            }
            if (_d.LongestUnbeatenRun >= 10) Event("unbeaten", 1, 45, ("count", N(_d.LongestUnbeatenRun)));
            var youngster = _d.Squad.Where(p => p.Age > 0 && p.Age <= 21 && p.Appearances >= 10 && p.AverageRating >= 6.9)
                .OrderByDescending(p => p.AverageRating).FirstOrDefault();
            if (youngster != null) Event("youngster", 1, 45, ("player", youngster.Name), ("age", N(youngster.Age)));
            var veteran = _d.Squad.Where(p => p.Age >= 33 && p.Appearances >= 15).OrderByDescending(p => p.AverageRating).FirstOrDefault();
            if (veteran != null) Event("veteran", 0, 35, ("player", veteran.Name), ("age", N(veteran.Age)));
            var leaving = _d.Squad.Where(p => p.ContractEnd is DateTime end && _d.Date is DateTime today && (end - today).TotalDays <= 365
                && p.AverageRating >= 7.0 && p.Appearances >= 15).OrderByDescending(p => p.AverageRating).FirstOrDefault();
            if (leaving != null) Event("contract", 0, 50, ("player", leaving.Name));
            Event(moodLevel >= 3 ? "managergood" : moodLevel <= 1 ? "managerbad" : "managermid", moodLevel >= 3 ? 1 : moodLevel <= 1 ? -1 : 0, 50, club);
            Event("nextseason", moodLevel >= 2 ? 1 : 0, 30, club);

            // ── Different kinds of fans, mixed in ──
            var favourite = _d.Squad.Where(p => p.Appearances >= 8 && p.AverageRating > 0)
                .OrderByDescending(p => p.AverageRating).ThenByDescending(p => p.Goals + p.Assists).FirstOrDefault();
            if (favourite != null) Event("onepick", 1, 55, ("player", favourite.Name), ("rating", Rating(favourite)), ("goals", N(favourite.Goals)));
            Event(moodLevel <= 2 ? "hooligan" : "hooliganhappy", moodLevel <= 2 ? -1 : 1, 62, club);
            Event("casual", 0, 25, club);
            Event("analyst", 0, 35, ("won", N(_d.Total.Won)), ("drawn", N(_d.Total.Drawn)), ("lost", N(_d.Total.Lost)),
                ("for", N(_d.Total.GoalsFor)), ("against", N(_d.Total.GoalsAgainst)));
            Event("oldfan", 0, 30, club);
            Event("joker", 0, 40, club);
            Event(moodLevel >= 2 ? "optimist" : "pessimist", moodLevel >= 2 ? 1 : -1, 30, club);

            // ── Turn events into posts ──
            int Variants(string key)
            {
                int count = 0;
                while (count < 9 && _s.Has("fans.post." + key + "." + count)) count++;
                return count;
            }
            int nicks = 0;
            while (nicks < 30 && _s.Has("fans.nick." + nicks)) nicks++;
            string NickName() => nicks == 0 ? "fan" : _s.Format("fans.nick." + random.Next(nicks), ("club", clubShort));
            string[] avatars = { "🦁", "🐯", "🦊", "🐻", "🐼", "🐸", "🐧", "🦉", "🐺", "🐙", "🦄", "🐝", "⚽", "🧢", "🧣", "📣" };
            string[] agos = { "fans.ago.min", "fans.ago.min", "fans.ago.hour", "fans.ago.hour", "fans.ago.day" };

            // Which kind of fan writes about what.
            string PersonaOf(string key, int tone) => key switch
            {
                "onepick" or "mvp" or "scorer" => "onepick",
                "hooligan" or "hooliganhappy" or "flop" or "defeat" or "relegated" or "managerbad" => "hooligan",
                "casual" or "mid" or "tophalf" => "casual",
                "analyst" or "beatpred" or "missedpred" or "unbeaten" or "fortresshi" or "fortresslo" => "analyst",
                "oldfan" or "veteran" or "champion" => "oldfan",
                "hit" or "contract" => "transfer",
                "youngster" => "youth",
                "joker" or "bigwin" => "joker",
                "pessimist" or "struggle" => "pessimist",
                _ => tone > 0 ? "optimist" : tone < 0 ? "pessimist" : "casual",
            };

            foreach (var e in events)
            {
                int variants = Variants(e.Key);
                if (variants == 0) continue;
                var post = new FanPost
                {
                    Nick = NickName(),
                    Avatar = avatars[random.Next(avatars.Length)],
                    Text = _s.Format("fans.post." + e.Key + "." + random.Next(variants), e.Args),
                    Tone = e.Tone,
                    Likes = e.Weight * 3 + random.Next(e.Weight * 4 + 20),
                    PersonaKey = PersonaOf(e.Key, e.Tone),
                };
                post.Persona = _s.Format("fans.persona." + post.PersonaKey, e.Args);
                if (post.Persona.Contains("{player}")) post.Persona = _s.Format("fans.persona.onepick.any");
                string ago = agos[random.Next(agos.Length)];
                post.Ago = _s.Format(ago, ("count", N(ago.EndsWith("min") ? 2 + random.Next(57) : ago.EndsWith("hour") ? 1 + random.Next(22) : 1 + random.Next(6))));
                int replies = e.Weight >= 60 ? 2 : e.Weight >= 40 ? 1 : 0;
                string replyKind = e.Tone > 0 ? "pos" : e.Tone < 0 ? "neg" : "fun";
                int replyVariants = 0;
                while (replyVariants < 12 && _s.Has("fans.reply." + replyKind + "." + replyVariants)) replyVariants++;
                var usedReplies = new HashSet<int>();
                for (int r = 0; r < replies && replyVariants > 0; r++)
                {
                    int pick = random.Next(replyVariants);
                    if (!usedReplies.Add(pick)) continue;
                    post.Replies.Add(new FanReply(NickName(), _s.Get("fans.reply." + replyKind + "." + pick)));
                }
                feed.Posts.Add(post);
            }
            if (feed.Posts.Count == 0) return;
            feed.Posts.Sort((a, b) => b.Likes.CompareTo(a.Likes));
            for (int i = 0; i < Math.Min(3, feed.Posts.Count); i++) feed.Posts[i].Hot = true;
            section.Add(feed);
        }
    }
}
