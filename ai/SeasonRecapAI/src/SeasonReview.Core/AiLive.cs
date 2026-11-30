using System;
using System.Collections.Generic;
using System.Linq;

namespace SeasonReview
{
    /// <summary>
    /// AI edition: what the person's AI wrote, shaped for the dashboard (Yagobi). Taken from the
    /// report (interview, column, rival fans, documentary) and from the kept answer (the last and
    /// next match, a verdict on each signing, a chant). Any part may be missing.
    /// </summary>
    internal static class AiLive
    {
        internal sealed class Part
        {
            public bool edition = true;
            public string writtenAt, engine;
            public List<Qa> interview;
            public Column column;
            public List<Rival> rivals;
            public Docu documentary;
            public Piece lastMatch, nextMatch;
            public List<Piece> signings;
            public string chant;
            /// <summary>v5.1: the AI's studio panel (invented pundits).</summary>
            public List<Pundit> pundits;
        }
        internal sealed class Pundit { public string name, role, text; }
        internal sealed class Qa { public string reporter, outlet, q, a; }
        internal sealed class Column { public string title, columnist, outlet, pullquote; public List<string> paragraphs = new(); }
        internal sealed class Rival { public string team, nick, text; }
        internal sealed class Docu { public string title, tagline; public List<Qa> episodes = new(); }
        internal sealed class Piece { public string title, text, player, about; }

        public static object Build(ReportDocument doc)
        {
            var part = new Part();
            if (doc == null) return part;
            var blocks = doc.Sections.SelectMany(s => s.Blocks).ToList();
            Try(() =>
            {
                var corner = blocks.OfType<AiCorner>().FirstOrDefault();
                if (corner == null) return;
                if (corner.Interview.Count > 0)
                    part.interview = corner.Interview.Take(8).Select(x => new Qa { reporter = x.Reporter, outlet = x.Outlet, q = x.Question, a = x.Answer }).ToList();
                if (corner.Column.Count > 0)
                {
                    part.column = new Column { title = corner.Headline, columnist = corner.Columnist, outlet = corner.Outlet, pullquote = corner.PullQuote };
                    part.column.paragraphs.AddRange(corner.Column.Take(6));
                }
            });
            Try(() =>
            {
                var rival = blocks.OfType<RivalFanFeed>().FirstOrDefault();
                if (rival != null && rival.Posts.Count > 0)
                    part.rivals = rival.Posts.Take(8).Select(x => new Rival { team = x.Team, nick = x.Nick, text = x.Text }).ToList();
            });
            Try(() =>
            {
                var docu = blocks.OfType<AiDocumentary>().FirstOrDefault();
                if (docu == null) return;
                part.documentary = new Docu { title = docu.Title, tagline = docu.Tagline };
                foreach (var (title, summary) in docu.Episodes.Take(8)) part.documentary.episodes.Add(new Qa { q = title, a = summary });
            });
            Try(() =>
            {
                part.writtenAt = doc.AiWrittenAt;
                var kept = AiEdition.LoadCached(doc);
                if (kept == null) return;
                part.engine = AiEdition.EngineLabel(kept.Engine);
                part.lastMatch = Of(kept.LastMatch);
                part.nextMatch = Of(kept.NextMatch);
                if (kept.Signings != null && kept.Signings.Count > 0) part.signings = kept.Signings.Select(Of).Where(x => x != null).ToList();
                part.chant = kept.Chant;
                if (kept.Pundits != null && kept.Pundits.Count > 0)
                    part.pundits = kept.Pundits.Take(5).Select(x => new Pundit { name = x.Name, role = x.Role, text = x.Text }).ToList();
            });
            return part;
        }

        private static Piece Of(AiPiece p) => p == null ? null : new Piece { title = p.Title, text = p.Text, player = p.Player, about = p.About };

        private static void Try(Action part)
        {
            try { part(); } catch (Exception) { /* one part missing never loses the rest */ }
        }
    }
}
