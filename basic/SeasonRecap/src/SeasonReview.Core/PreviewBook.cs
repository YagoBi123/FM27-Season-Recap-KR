using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>prv-book-v1 (jacob 12-14, 시즌 프리뷰 → 결산 '시즌 전 예상 vs 실제'): the 야고비 window keeps what its season preview
    /// said before the first league game (our likeliest place, the league's favourite) and how many of the season's storylines
    /// came true; the in-FM recap (Ctrl+F6 and 결산만 모드) reads it for one sentence. Per career + club + season (prv-key-v2: a new career
    /// of the same club or another save never reads this one's call), last 40. Nothing goes to FM.</summary>
    internal static class PreviewBook
    {
        internal static string File; // set by the plugin
        private static readonly object Gate = new();
        private static Dictionary<string, Entry> _book;
        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true };

        internal sealed class Entry
        {
            public string Career, Club, Season, Fav, At;
            public int? Pos, Lo, Hi, Hit, Done, Total;
        }

        internal static string Save(string body)
        {
            try
            {
                var e = JsonSerializer.Deserialize<Entry>(body ?? "", Options);
                if (e == null || string.IsNullOrWhiteSpace(e.Career) || string.IsNullOrWhiteSpace(e.Club) || Year(e.Season) == null) return "{\"ok\":false}";
                if (e.Lo is not int lo || e.Hi is not int hi || lo <= 0 || hi < lo || hi > 60) { e.Lo = null; e.Hi = null; }
                if (e.Pos is int p && (p <= 0 || p > 60)) e.Pos = null;
                if (e.Lo == null && (e.Total ?? 0) <= 0) return "{\"ok\":false}";
                e.Career = e.Career.Trim(); if (e.Career.Length > 200) e.Career = e.Career.Substring(0, 200);
                e.Club = Clip(e.Club); e.Fav = Clip(e.Fav); e.Season = Clip(e.Season); e.At = Clip(e.At);
                if (e.Total is int t && (t < 0 || t > 20)) e.Total = null;
                if (e.Hit is int h && (h < 0 || h > (e.Total ?? 20))) e.Hit = null;
                DiskWrites.Demand("the preview book");
                lock (Gate)
                {
                    var book = Load();
                    book[Key(e.Career, e.Club, e.Season)] = e;
                    if (book.Count > 40)
                        foreach (var old in book.OrderBy(kv => kv.Value.At ?? "").Take(book.Count - 40).Select(kv => kv.Key).ToList()) book.Remove(old);
                    if (!string.IsNullOrEmpty(File))
                    {
                        string tmp = File + ".tmp";
                        System.IO.File.WriteAllText(tmp, JsonSerializer.Serialize(book, Options));
                        if (System.IO.File.Exists(File)) System.IO.File.Delete(File);
                        System.IO.File.Move(tmp, File);
                    }
                }
                return "{\"ok\":true}";
            }
            catch (Exception) { return "{\"ok\":false}"; }
        }

        /// <param name="career">the same id the 야고비 window sends: (save name or career name) + "|" + career start</param>
        internal static Entry Find(string career, string club, string season)
        {
            if (string.IsNullOrWhiteSpace(career) || string.IsNullOrWhiteSpace(club) || Year(season) == null) return null;
            lock (Gate) return Load().TryGetValue(Key(career.Trim(), club, season), out var e) ? e : null;
        }

        internal static void Reset() { lock (Gate) _book = null; }

        private static Dictionary<string, Entry> Load()
        {
            if (_book != null) return _book;
            _book = new Dictionary<string, Entry>(StringComparer.Ordinal);
            try
            {
                if (!string.IsNullOrEmpty(File) && System.IO.File.Exists(File))
                    _book = JsonSerializer.Deserialize<Dictionary<string, Entry>>(System.IO.File.ReadAllText(File), Options) ?? _book;
            }
            catch (Exception) { }
            return _book;
        }

        private static string Key(string career, string club, string season) => career + "||" + club.Trim().ToLowerInvariant() + "|" + Year(season);
        private static string Year(string season)
        {
            if (string.IsNullOrEmpty(season)) return null;
            for (int i = 0; i + 4 <= season.Length; i++)
                if (char.IsDigit(season[i]) && char.IsDigit(season[i + 1]) && char.IsDigit(season[i + 2]) && char.IsDigit(season[i + 3])) return season.Substring(i, 4);
            return null;
        }
        private static string Clip(string s) => s == null ? null : (s.Length > 60 ? s.Substring(0, 60) : s).Trim();
    }
}
