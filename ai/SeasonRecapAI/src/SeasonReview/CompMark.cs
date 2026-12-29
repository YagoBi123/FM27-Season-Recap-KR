using System;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>comp-mark-v1 (jacob 12-26 '로고 왜 안가져와 epl로고'): the logo of the competition being played, from the user's own FM graphics folder,
    /// for the places on FM where our drawn emblem stands. Nothing of it is ever shipped; without a file the emblem stays. The file is read and
    /// unpacked once, always on a worker. System and SeasonReview.Core only.</summary>
    internal static class CompMark
    {
        private const int Size = 240;
        private static readonly object Gate = new();
        private static byte[] _of; private static BoardArt.Picture _made;

        /// <summary>The competition of the match on now, in the words of the game.</summary>
        internal static string Now => LiveMatch.MatchNow?.comp?.Trim() is { Length: > 0 } name ? name : null;

        /// <summary>A competition's set writes its own name beside the mark, so worn on another day it keeps its own emblem. Same words as live/mod-compday.js.</summary>
        internal static bool Fits(string set, string comp)
        {
            string own = set switch
            {
                "seri" => "^(이탈리아|italian)?(세리에a|seriea)(tim|enilive)?$", "liga" => "^(라리가|laliga)(?!2|hypermotion|하이퍼모션)", "bund" => "^(독일)?(분데스리가|bundesliga)1?$",
                "roar" => "유로파리그|europaleague", "road" => "컨퍼런스리그|conferenceleague", "facup" => "^(emirates|에미레이트|에미레이츠|잉글랜드|english)?fa(컵|cup)$",
                "lcup" => "카라바오|carabao|^(efl|잉글랜드리그|englishleague)(컵|cup)$", "copa" => "코파델레이|copadelrey", "pokal" => "dfb포칼|dfbpokal", "coppa" => "^(코파이탈리아|coppaitalia)",
                "shield" => "(커뮤니티|채리티)[실쉴]드|(community|charity)shield", "sce" => "supercopadeespa|수페르코파데에스파|스페인슈퍼컵|^(슈퍼컵|supercup)$", "dsc" => "beckenbauer|베켄바워|dfl슈퍼컵|dflsupercup|독일슈퍼컵|^(슈퍼컵|supercup)$",
                "sci" => "supercoppaitaliana|수페르코파이탈리아|이탈리아슈퍼컵|^(슈퍼컵|supercup)$", _ => null
            };
            return own == null || comp != null && Regex.IsMatch(Regex.Replace(comp.ToLowerInvariant(), "[^\\p{L}\\p{N}]", ""), own);
        }

        /// <summary>The file as PNG, or null. From a worker: the first call of a save reads it from the disk.</summary>
        internal static byte[] File(string comp)
        {
            if (string.IsNullOrWhiteSpace(comp)) return null;
            try { return LiveHub.Picture("complogo", null, comp.Trim()); } catch (Exception) { return null; }
        }

        // These two looks are worn in any competition, but only their own emblem comes apart; another one lost most of itself (PC 12-28: the EFL's).
        private static bool TakesApart(string set, string comp) => set is not ("nova" or "isle") ||
            comp != null && Regex.IsMatch(Regex.Replace(comp.ToLowerInvariant(), "[^\\p{L}\\p{N}]", ""), set == "nova" ? "^(uefa|유럽|유러피언)?(챔피언스리그|championsleague)" : "^(잉글랜드|잉글리시|english|england)?(프리미어리그|premierleague)$");
        private static byte[] _partsOf; private static string _partsFor; private static System.Collections.Generic.Dictionary<string, GoalBarInk.Shape> _parts;

        /// <summary>goal-bar-v1: the logo in the flat parts a goal bar moves, or null when this file is not one we can take apart. Worked out once per logo, on a worker.</summary>
        internal static System.Collections.Generic.Dictionary<string, GoalBarInk.Shape> Parts(string set, string comp)
        {
            if (!TakesApart(set, comp) || File(comp) is not { } png) return null;
            lock (Gate)
            {
                if (ReferenceEquals(png, _partsOf) && set == _partsFor) return _parts;
                System.Collections.Generic.Dictionary<string, GoalBarInk.Shape> made = null;
                try
                {
                    Plugin.LoadArtworkDecoder();
                    var p = ArtworkPixels.Decode(new ArtworkImage("image/png", new Lazy<byte[]>(() => png)), 1024);
                    if (p != null) { var pic = new BoardArt.Picture { W = p.Width, H = p.Height, Rgba = (byte[])p.Rgba.Clone() }; BoardArt.Turn(pic); made = GoalBarLogo.Parts(set, pic.W, pic.H, pic.Rgba); }
                }
                catch (Exception) { made = null; }
                _partsOf = png; _partsFor = set; return _parts = made;
            }
        }

        // Workers only. The competition pack can supply a ball as well as a badge.
        internal static BoardArt.Picture Ball(ReportArtwork art, string comp)
        {
            try
            {
                var image = art.CompBall(comp);
                if (image == null) return default;
                Plugin.LoadArtworkDecoder();
                var pixels = ArtworkPixels.Decode(image, Size);
                if (pixels == null) return default;
                var picture = new BoardArt.Picture { W = pixels.Width, H = pixels.Height, Rgba = (byte[])pixels.Rgba.Clone() };
                BoardArt.Turn(picture);
                return picture;
            }
            catch (Exception) { return default; }
        }

        /// <summary>The logo cut to what is drawn on it, top row first, with a thin rim so that it stands on a light and on a dark ground. No picture = Rgba null.</summary>
        internal static BoardArt.Picture Of(string comp)
        {
            if (File(comp) is not { } png) return default;
            lock (Gate)
            {
                if (ReferenceEquals(png, _of)) return _made;
                BoardArt.Picture made = default;
                try
                {
                    Plugin.LoadArtworkDecoder();   // GOAL can come before any photo has been unpacked
                    var p = ArtworkPixels.Decode(new ArtworkImage("image/png", new Lazy<byte[]>(() => png)), Size);
                    if (p != null) { made = new BoardArt.Picture { W = p.Width, H = p.Height, Rgba = (byte[])p.Rgba.Clone() }; BoardArt.Turn(made); made = BoardArt.Rimmed(made); }   // unpacked for Unity, lowest row first
                }
                catch (Exception) { made = default; }   // a damaged file: our emblem
                _of = png; return _made = made;
            }
        }
    }
}
