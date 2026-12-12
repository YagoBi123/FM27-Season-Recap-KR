using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    // The cover's "at a glance" strip: the career trophy room in miniature and one line from each
    // fun page (fortress, team style, newspaper, awards, replay, best player card, best signing).
    // Built last, from blocks the other pages already made, so nothing is worked out twice and
    // a page that is missing simply leaves its teaser out.
    internal sealed partial class ReportBuilder
    {
        private void AddCoverTeasers(ReportDocument doc)
        {
            var summary = doc.Sections.FirstOrDefault(section => section.Id == "summary");
            if (summary == null || summary.Blocks.Count == 0) return;
            T Find<T>(string id) where T : Block =>
                doc.Sections.FirstOrDefault(section => section.Id == id)?.Blocks.OfType<T>().FirstOrDefault();

            var teasers = new CoverTeasers { Title = _s.Get("cover.teasers"), More = _s.Get("cover.more") };

            var room = Find<TrophyRoom>("career");
            var view = room?.Rooms.FirstOrDefault();
            if (view != null && view.Total > 0)
            {
                teasers.Room = view;
                teasers.RoomTitle = _s.Get("cover.room");
                teasers.RoomCount = _s.Format("cover.room.count", ("count", N(view.Total)));
                // recap-glory-v1 ④: this season's trophies are marked NEW in the career cabinet.
                int won = view.Shelves.Sum(s => s.Wins.Count(w => w.Season == _d.Season));
                if (won > 0 && _d.Season != null)
                {
                    teasers.RoomCount = _s.Format("cover.room.count.plus", ("count", N(view.Total)), ("now", N(won)));
                    teasers.RoomSeason = _d.Season;
                    teasers.RoomNew = _s.Get("glory.new");
                }
                teasers.RoomTarget = "career";
            }

            void Add(string icon, string key, string value, string sub, string target, ArtworkImage image = null)
            {
                if (string.IsNullOrWhiteSpace(value)) return;
                teasers.Items.Add(new CoverTeaser(icon, _s.Get("cover.t." + key), value, sub ?? "", target, image));
            }

            var fortress = doc.Sections.FirstOrDefault(sec => sec.Id == "league")?.Blocks.OfType<GradeCard>().FirstOrDefault(g => g.Kind == "home" && !g.Locked);
            if (fortress != null)
                Add(fortress.Icon, "fortress", fortress.Grade, fortress.NextText, "league");

            var replay = Find<SeasonReplay>("league");
            if (replay != null && replay.Matches.Count >= 2)
                Add("🎬", "replay", _s.Format("cover.replay.value", ("points", N(replay.Matches[replay.Matches.Count - 1].Points))),
                    _s.Format("cover.replay.sub", ("count", N(replay.Matches.Count))), "league");

            var fans = Find<FanFeed>("fans");
            if (fans != null)
                Add("📣", "fans", fans.MoodLabel + " · " + fans.Mood, fans.Posts.FirstOrDefault()?.Text, "fans");

            var style = Find<TeamStyleCard>("story");
            if (style != null) Add("🧭", "style", style.Code, style.Name, "story");

            var paper = Find<Newspaper>("story");
            if (paper != null) Add("📰", "paper", paper.Headline, paper.Masthead, "story");

            var awards = Find<AwardsCeremony>("story");
            if (awards != null && awards.Awards.Count > 0)
                Add("🏅", "awards", _s.Format("cover.awards.value", ("count", N(awards.Awards.Count))), _s.Get("cover.awards.sub"), "story");

            var wrapped = Find<WrappedDeck>("wrapped");
            if (wrapped != null && wrapped.Slides.Count > 0)
                Add("▶", "wrapped", _s.Format("cover.wrapped.value", ("count", N(wrapped.Slides.Count + 1))), _s.Get("cover.wrapped.sub"), "wrapped");

            var managerType = Find<ManagerTypeCard>("career");
            if (managerType != null) Add("🧠", "mtype", managerType.Code, managerType.Name, "career");

            var futSquad = Find<FutSquad>("fut");
            var cards = Find<PlayerCards>("players");
            var best = cards?.Cards.FirstOrDefault();
            if (futSquad?.Mvp is { } futMvp)
                Add("🃏", "card", futMvp.Overall + " " + futMvp.Position + " · " + futMvp.Name, futMvp.KindLabel, "fut", futMvp.Portrait);
            else if (best != null)
                Add("🃏", "card", best.Rating + " · " + best.Name,
                    best.Tier >= 0 && best.Tier < cards.TierNames.Count ? cards.TierNames[best.Tier] : "", "players", best.Portrait);

            if (!_d.Unavailable.Contains("transfers"))
            {
                var hit = TransferVerdicts().Where(v => v.Grade >= 3).OrderByDescending(v => v.Grade).ThenByDescending(v => v.Deal.Fee).FirstOrDefault();
                if (hit != null)
                    Add("💸", "signing", hit.Player.Name, _s.Get("verdict.grade." + hit.Grade), "transfers", _d.Artwork?.Face(hit.Player.PersonId));
            }

            if (teasers.Items.Count == 0 && teasers.Room == null) return;
            // Right after the manager level card (or the opening paragraph) on the cover.
            int at = summary.Blocks.FindIndex(block => block is ManagerLevelCard);
            if (at < 0) at = summary.Blocks.FindIndex(block => block is Paragraph);
            summary.Blocks.Insert(at < 0 ? 0 : at + 1, teasers);
        }
    }
}
