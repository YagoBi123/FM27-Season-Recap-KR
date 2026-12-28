using System;
using System.Collections.Generic;

namespace SeasonReview
{
    /// <summary>Which of the two teams a shirt of the 2D picture is. The two shirts most men wear are told apart together: ours is the one whose numbers fit our men better than the other's.
    /// So numbers that both teams have, or a team whose men are not told, leave nobody without a side.
    /// In a friendly both teams wear 1 to 11 (PC 12-28, Man City–PSG: a whole half without sides): then the names on the shirts say it, and after them the colours FM names for the two teams.</summary>
    internal sealed class CastKits
    {
        internal sealed class Kit { internal int Men, Ours, Theirs, Side; internal int Score => Ours - Theirs; }
        internal const int Enough = 60;   // looks: about a quarter of a minute, then the shirts are known
        private readonly Dictionary<long, Kit> _all = new(); private Kit _one, _two; private int _looks;
        internal bool Known => _one is { Side: not 0 };
        /// <summary>Both teams have one and the same shirt here: each man goes by his number.</summary>
        internal bool Same { get; private set; }
        /// <summary>The numbers have had their time and say nothing: the names on the shirts are worth a look.</summary>
        internal bool Stuck => !Known && _looks >= 12;
        /// <summary>What told them apart, for the log.</summary>
        internal string By { get; private set; } = "nothing";
        internal bool Done => Known && _looks >= Enough;
        internal void Clear() { _all.Clear(); _one = _two = null; _looks = 0; Same = false; By = "nothing"; }

        /// <summary>One man of a look. ours, theirs: a man of that team with this number is on the pitch.</summary>
        internal void See(long shirt, bool ours, bool theirs)
        {
            if (!_all.TryGetValue(shirt, out var kit)) { if (_all.Count > 40) Clear(); _all[shirt] = kit = new Kit(); }
            kit.Men++; if (ours && !theirs) kit.Ours++; else if (theirs && !ours) kit.Theirs++;
        }

        /// <summary>After all men of a look.</summary>
        internal void Settle(int us = -1, int them = -1)
        {
            _looks++; Kit one = null, two = null; int men = 0;
            foreach (var kit in _all.Values) { men += kit.Men; kit.Side = 0; if (one == null || kit.Men > one.Men) { two = one; one = kit; } else if (two == null || kit.Men > two.Men) two = kit; }
            _one = one; _two = two; Same = one != null && one.Men > men * .7; if (one == null || two == null || Same) return;
            foreach (var kit in _all.Values) kit.Side = Math.Abs(kit.Score) * 2 >= _looks ? Math.Sign(kit.Score) : 0;   // the men in goal
            int gap = one.Score - two.Score; bool sure = Math.Abs(gap) >= 3 && gap != 0 && Math.Abs(gap) * 2 >= _looks && two.Men >= _looks * 5; one.Side = sure ? Math.Sign(gap) : 0; if (sure) By = "men"; else if (_looks >= 24) { one.Side = Colour(one, two, us, them); By = one.Side == 0 ? "nothing" : "colours"; } two.Side = -one.Side;
        }

        // us, them: the colours of the two teams, -1 = not known. Clear only when they fit one way round much better than the other.
        private int Colour(Kit one, Kit two, int us, int them)
        {
            int a = 0, b = 0; foreach (var (shirt, kit) in _all) { if (kit == one) a = (int)(shirt >> 24); else if (kit == two) b = (int)(shirt >> 24); }
            double gap = 0; if (us >= 0) gap += Far(b, us) - Far(a, us); if (them >= 0) gap += Far(a, them) - Far(b, them); return Math.Abs(gap) < 70 ? 0 : Math.Sign(gap);
        }
        private static double Far(int a, int b) { double r = (a >> 16 & 255) - (b >> 16 & 255), g = (a >> 8 & 255) - (b >> 8 & 255), c = (a & 255) - (b & 255); return Math.Sqrt(r * r + g * g + c * c); }
        /// <summary>"#rrggbb" as a number, -1 = none.</summary>
        internal static int Rgb(string hex) => hex is { Length: 7 } && int.TryParse(hex.AsSpan(1), System.Globalization.NumberStyles.HexNumber, System.Globalization.CultureInfo.InvariantCulture, out int c) ? c : -1;

        /// <summary>The name on a shirt belongs to this man: its longest word is a word of his name.</summary>
        internal static bool Named(string shirt, string man)
        {
            string best = ""; foreach (string word in Words(shirt)) if (word.Length > best.Length) best = word; if (best.Length < 2) return false;
            foreach (string word in Words(man)) if (word == best) return true; return false;
        }
        private static string[] Words(string text)
        {
            var all = new System.Text.StringBuilder(); foreach (char c in (text ?? "").Normalize(System.Text.NormalizationForm.FormD)) if (char.IsLetter(c)) all.Append(char.ToUpperInvariant(c)); else if (char.GetUnicodeCategory(c) != System.Globalization.UnicodeCategory.NonSpacingMark && c is not ('\'' or '’')) all.Append(' ');
            return all.ToString().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        }

        /// <summary>1 = ours, 2 = theirs, 0 = not known.</summary>
        internal int Side(long shirt, bool ours, bool theirs)
        {
            int side = !Same && _all.TryGetValue(shirt, out var kit) ? kit.Side : 0;
            if (side == 0 && ours != theirs && (Same || !_all.TryGetValue(shirt, out var own) || own != _one && own != _two)) side = ours ? 1 : -1;
            return side > 0 ? 1 : side < 0 ? 2 : 0;
        }

        internal string Say() { string say = Same ? " (one shirt for both)" : " by " + By; foreach (var (shirt, kit) in _all) say += FormattableString.Invariant($" {shirt >> 24:x6}/{shirt & 0xffffff:x6}: {kit.Men / Math.Max(1.0, _looks):0.#} men, ours {kit.Ours} theirs {kit.Theirs} → {kit.Side}"); return say; }
    }
}
