using System;
using System.Diagnostics;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>
    /// first-read-v1: the first review of an FM run stopped the game for about one second (74 of 86 logged runs, 0.65-1.5 s).
    /// The work itself takes a few ms. The second is .NET compiling the review code the first time it is used, on the game's thread.
    /// The background step that prepares the first read uses that code once here, on a throwaway copy of the same read, so the
    /// game's thread finds it compiled.
    /// </summary>
    internal static class FirstUse
    {
        private static int _done;
        private static int _slowLogs;

        /// <summary>
        /// Background thread only, before the read's own <see cref="SeasonDataBuilder.Build"/> (which sets the shared club ids again).
        /// Never throws. The report and panel builders are run; the dashboard snapshot is only compiled, because running it
        /// records the month and day books.
        /// </summary>
        public static void Rehearse(GameRecord raw, Func<Strings> strings, string version)
        {
            if (raw == null || System.Threading.Interlocked.CompareExchange(ref _done, 1, 0) != 0) return;
            long start = Stopwatch.GetTimestamp();
            try
            {
                using (DiskWrites.Forbid("the first-use rehearsal"))
                {
                    foreach (var type in new[] { typeof(LiveSnapshot), typeof(LiveHub), typeof(ReportBuilder), typeof(MonthBook),
                        typeof(LeagueForm), typeof(CareerSeasonCard), typeof(Headline), typeof(ChallengeItem), typeof(AchievementShelf) }) Compile(type);
                    LiveSnapshot.WarmJson();
                    var copy = SeasonDataBuilder.Build(raw, _ => { });
                    if (string.IsNullOrWhiteSpace(copy.Club)) { _done = 0; return; }   // the save was still loading: the next read rehearses
                    var text = strings();
                    // Its own money text: FM's formatter belongs to the game's thread.
                    PanelModelBuilder.Build(ReportBuilder.Build(copy, text, pounds => "£" + pounds.ToString("N0"), version), text);
                }
                LiveHub.Trace?.Invoke("[first-read] prepared in the background in " + Ms(start).ToString("0") + " ms");
            }
            catch (Exception e) { LiveHub.Trace?.Invoke("[first-read] not prepared: " + e.GetType().Name + ": " + e.Message); }
        }

        /// <summary>One line when building a review held the game's thread over 50 ms (at most 5 lines).</summary>
        public static void NoteGameThread(long start, string source)
        {
            double ms = Ms(start);
            if (ms < 50 || _slowLogs >= 5) return;
            _slowLogs++;
            LiveHub.Trace?.Invoke("[first-read] the review held the game for " + ms.ToString("0") + " ms (" + source + ")");
        }

        private static double Ms(long start) => (Stopwatch.GetTimestamp() - start) * 1000d / Stopwatch.Frequency;

        private static void Compile(Type type)
        {
            const BindingFlags own = BindingFlags.Instance | BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.DeclaredOnly;
            if (type.ContainsGenericParameters) return;
            foreach (var method in type.GetMethods(own))
            {
                if (method.IsAbstract || method.ContainsGenericParameters) continue;
                try { RuntimeHelpers.PrepareMethod(method.MethodHandle); } catch (Exception) { }   // compiled at first use then, as before
            }
            foreach (var nested in type.GetNestedTypes(BindingFlags.Public | BindingFlags.NonPublic)) Compile(nested);
        }
    }

    internal static partial class LiveSnapshot
    {
        /// <summary>first-read-v1: one empty object of every snapshot type through the same options, so System.Text.Json knows them.</summary>
        internal static void WarmJson()
        {
            foreach (var type in typeof(LiveSnapshot).GetNestedTypes(BindingFlags.Public | BindingFlags.NonPublic))
            {
                if (!type.IsClass || type.IsAbstract || type.ContainsGenericParameters || type.GetConstructor(Type.EmptyTypes) == null) continue;
                if (typeof(System.Text.Json.Serialization.JsonConverter).IsAssignableFrom(type)) continue;
                try { JsonSerializer.Serialize(Activator.CreateInstance(type), type, Options); } catch (Exception) { }   // not a part of the snapshot
            }
        }
    }
}
